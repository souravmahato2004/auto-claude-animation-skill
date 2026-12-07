#!/usr/bin/env python3
"""YouTube Data API v3 uploader for our two channels (Hindi Your Channel + the English channel, see kb/11_channels.md).
  Pick the channel with `channel: english` in notes/youtube.md ## Upload, or --channel <folder>; default hindi.

  python tools/yt_upload.py auth                      # one time: owner signs in + clicks Allow in the browser
  python tools/yt_upload.py check                     # which channel the saved login belongs to
  python tools/yt_upload.py upload projects/<slug>    # DRY RUN: shows exactly what would be sent
  python tools/yt_upload.py upload projects/<slug> --yes   # really upload
  python tools/yt_upload.py status projects/<slug>    # privacy / processing / scheduled time of the uploaded video
  python tools/yt_upload.py update projects/<slug> [--yes]   # re-send title/description/tags/privacy/schedule/thumbnail of the uploaded video

Metadata comes from projects/<slug>/notes/youtube.md:
  ## Title / ## Description / ## Tags (comma separated) / ## Pinned comment   (free text sections)
  ## Upload   (key: value lines)
     file: final/<slug>_labels.mp4
     privacy: public | unlisted | private | schedule
     publish_at: 2026-12-04 00:00          (only for schedule; local time in channel.json timezone, IST)
     playlist: Sati Ka Shraap              (optional; created if missing)
     made_for_kids: no                     (optional, default from channel.json)
     comment: yes                          (optional; posts the Pinned comment text; pinning itself is manual)
     thumbnail: final/<slug>_thumb.jpg     (make with tools/thumb.py; REQUIRED for part-wise videos)
Part rule (owner, 3 Dec 2026): if the slug/title says Bhaag/Part N, the thumbnail must exist (with BHAAG N on it)
and the description must say "Bhaag N". The tool refuses otherwise.
Safety: never re-uploads a project that already has a video id in its Result section (use --force);
refuses if the signed-in channel is not channel.json's channel_id; always sets privacyStatus explicitly
(the API default is PUBLIC).
"""
import sys, os, re, json, time, datetime, subprocess, argparse, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def _pick_channel():
    """Two channels (owner, 4 Dec 2026): channel/hindi (Hindi, default) and channel/english (English).
    Chosen by `--channel <folder>` or by a `channel: <folder>` line in the project's notes/youtube.md ## Upload."""
    argv = sys.argv[1:]
    if '--channel' in argv: return argv[argv.index('--channel') + 1]
    for a in argv:
        n = os.path.join(a, 'notes/youtube.md')
        if os.path.isdir(a) and os.path.exists(n):
            m = re.search(r'(?m)^channel:\s*(\S+)', open(n, encoding='utf-8').read())
            if m: return m.group(1)
    return 'hindi'
CH_NAME = _pick_channel()
CH = json.load(open(os.path.join(ROOT, f'channel/{CH_NAME}/channel.json')))
SECRET = os.path.join(ROOT, CH['client_secret'])
TOKEN = os.path.join(ROOT, CH['token'])
SCOPES = ['https://www.googleapis.com/auth/youtube.upload',
          'https://www.googleapis.com/auth/youtube.force-ssl']   # force-ssl: playlists, comments, status reads

# ------------------------------------------------------------------ auth
def creds(interactive=False):
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request
    c = Credentials.from_authorized_user_file(TOKEN, SCOPES) if os.path.exists(TOKEN) else None
    if c and c.expired and c.refresh_token:
        try:
            c.refresh(Request())
        except Exception as e:
            print('token refresh failed:', e); c = None
    if not c or not c.valid:
        if not interactive:
            sys.exit(f'Not signed in. Run: python tools/yt_upload.py auth --channel {CH_NAME}')
        if not os.path.exists(SECRET):
            sys.exit(f'Missing {CH["client_secret"]} (download the OAuth "Desktop app" client JSON from Google Cloud).')
        from google_auth_oauthlib.flow import InstalledAppFlow
        flow = InstalledAppFlow.from_client_secrets_file(SECRET, SCOPES)
        c = flow.run_local_server(port=0, prompt='consent', access_type='offline',
                                  open_browser=False, authorization_prompt_message='AUTH_URL {url}')
    os.makedirs(os.path.dirname(TOKEN), exist_ok=True)
    with open(TOKEN, 'w') as f: f.write(c.to_json())
    os.chmod(TOKEN, 0o600)
    return c

def yt(interactive=False):
    from googleapiclient.discovery import build
    return build('youtube', 'v3', credentials=creds(interactive), cache_discovery=False)

def my_channel(y):
    r = y.channels().list(part='id,snippet', mine=True).execute()
    return [(i['id'], i['snippet']['title']) for i in r.get('items', [])]

def ensure_channel(y):
    chans = my_channel(y)
    ids = [c[0] for c in chans]
    if not CH['channel_id']:
        sys.exit(f'STOP: channel/{CH_NAME}/channel.json has no channel_id yet. Signed in as {chans}; put the right id there first.')
    if CH['channel_id'] not in ids:
        sys.exit(f'STOP: signed-in channel(s) {chans} is not {CH["name"]} ({CH["channel_id"]}). Run auth again with the right account.')
    return chans

# ------------------------------------------------------------------ metadata
def read_notes(proj):
    p = os.path.join(proj, 'notes/youtube.md')
    txt = open(p, encoding='utf-8').read()
    secs, cur = {}, None
    for line in txt.splitlines():
        m = re.match(r'^##\s+(.+?)\s*$', line)
        if m: cur = m.group(1).strip().lower(); secs[cur] = []; continue
        if cur is not None: secs[cur].append(line)
    S = {k: '\n'.join(v).strip() for k, v in secs.items()}
    up = {}
    for line in S.get('upload', '').splitlines():
        if ':' in line and not line.strip().startswith('#'):
            k, v = line.split(':', 1); up[k.strip().lower()] = v.strip()
    return p, txt, S, up

def tz():
    sgn = 1 if CH['timezone'][0] == '+' else -1
    h, m = CH['timezone'][1:].split(':')
    return datetime.timezone(sgn*datetime.timedelta(hours=int(h), minutes=int(m)))

def build_request(proj):
    p, txt, S, up = read_notes(proj)
    D = CH['defaults']
    errs = []
    title = S.get('title', '').strip()
    desc = S.get('description', '').strip()
    tags = [t.strip() for t in S.get('tags', '').replace('\n', ',').split(',') if t.strip()]
    if not title: errs.append('no ## Title')
    if len(title) > 100: errs.append(f'title is {len(title)} chars (max 100)')
    if '<' in title + desc or '>' in title + desc: errs.append('< or > not allowed in title/description')
    if len(desc.encode('utf-8')) > 5000: errs.append('description over 5000 bytes')
    tag_len = sum(len(t) + (2 if ' ' in t else 0) for t in tags) + max(0, len(tags) - 1)
    if tag_len > 500: errs.append(f'tags total {tag_len} chars (max 500)')
    f = up.get('file', '')
    fpath = f if os.path.isabs(f) else os.path.join(proj, f)
    if not f or not os.path.exists(fpath): errs.append(f'file not found: {fpath}')
    privacy = up.get('privacy', '').lower()
    if privacy not in ('public', 'unlisted', 'private', 'schedule'): errs.append('Upload privacy must be public/unlisted/private/schedule')
    status = {'privacyStatus': 'private' if privacy == 'schedule' else privacy,
              'selfDeclaredMadeForKids': up.get('made_for_kids', D['made_for_kids']).lower() in ('yes', 'true'),
              'containsSyntheticMedia': up.get('synthetic', D['synthetic']).lower() in ('yes', 'true'),
              'embeddable': True, 'license': 'youtube'}
    when = None
    if privacy == 'schedule':
        try:
            when = datetime.datetime.strptime(up.get('publish_at', ''), '%Y-%m-%d %H:%M').replace(tzinfo=tz())
        except ValueError:
            errs.append('publish_at must look like 2026-12-04 00:00')
        if when:
            if when < datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=20):
                errs.append(f'publish_at {when} is not at least 20 min in the future')
            status['publishAt'] = when.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')
    info = {}
    if os.path.exists(fpath):
        pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height',
                                        '-of', 'json', fpath], capture_output=True, text=True).stdout or '{}')
        v = [s for s in pr.get('streams', []) if s.get('codec_type') == 'video']
        info = {'duration': float(pr.get('format', {}).get('duration', 0)), 'size_mb': round(os.path.getsize(fpath)/1048576, 1),
                'w': v[0]['width'] if v else 0, 'h': v[0]['height'] if v else 0,
                'audio': any(s.get('codec_type') == 'audio' for s in pr.get('streams', []))}
        if info['h'] <= info['w']: errs.append('video is not vertical (Shorts need vertical)')
        if info['duration'] > 180: errs.append('longer than 3 min (Shorts limit)')
        if not info['audio']: errs.append('no audio stream')
    # owner rule: part-wise videos need the part number on the thumbnail and in the description
    pm = re.search(r'(?:bhaag|part)[\s_-]*(\d+)', os.path.basename(proj) + ' ' + title, re.I)
    part = int(pm.group(1)) if pm else None
    th = up.get('thumbnail', '').strip()
    thumb = (th if os.path.isabs(th) else os.path.join(proj, th)) if th else ''
    if th and not os.path.exists(thumb): errs.append(f'thumbnail not found: {thumb}')
    if thumb and os.path.exists(thumb) and os.path.getsize(thumb) > 50*1024*1024: errs.append('thumbnail over 50 MB')
    if part:
        word = 'Part' if D['language'].startswith('en') else 'Bhaag'
        if not th: errs.append(f'part video ({word} {part}): add a thumbnail with {word.upper()} {part} (tools/thumb.py ... --part {part}{" --label PART" if word == "Part" else ""})')
        if not re.search(rf'{word}\s*{part}\b|भाग\s*{part}\b', desc, re.I): errs.append(f'part video: description must mention "{word} {part}"')
        # owner rule (3 Dec 2026): part-wise Shorts ~1 minute; 4 Dec 2026 owner: "a little more than 1 min is acceptable" -> cap 66 s
        if info.get('duration', 0) > 66.0: errs.append(f'part video is {info["duration"]:.1f} s: part-wise Shorts must be about 1 min (max 66 s, owner rule)')
    body = {'snippet': {'title': title, 'description': desc, 'tags': tags, 'categoryId': up.get('category', D['category']),
                        'defaultLanguage': up.get('language', D['language']), 'defaultAudioLanguage': up.get('language', D['language'])},
            'status': status}
    vid = re.search(r'youtu(?:\.be/|be\.com/(?:shorts/|watch\?v=))([\w-]{11})', S.get('result', ''))
    return dict(part=part, thumb=thumb, notes=p, notes_txt=txt, S=S, up=up, file=fpath, info=info, body=body, when=when, errs=errs,
                playlist=up.get('playlist', '').strip(), comment=up.get('comment', 'no').lower() == 'yes',
                comment_text=S.get('pinned comment', '').strip(), existing=vid.group(1) if vid else None)

def show(R):
    b = R['body']; s = b['status']
    print('Channel :', CH['name'], CH['channel_id'])
    print('File    :', R['file'], R['info'])
    print('Title   :', b['snippet']['title'])
    print('Privacy :', s['privacyStatus'], '| publishAt (UTC):', s.get('publishAt', '-'),
          '| local:', R['when'].strftime('%d %b %Y %H:%M') + ' IST' if R['when'] else '')
    print('Kids    :', s['selfDeclaredMadeForKids'], '| synthetic:', s['containsSyntheticMedia'],
          '| lang:', b['snippet']['defaultLanguage'], '| category:', b['snippet']['categoryId'])
    print('Tags    :', len(b['snippet']['tags']), '| playlist:', R['playlist'] or '-', '| comment:', R['comment'])
    print('Part    :', R['part'] or '-', '| thumbnail:', R['thumb'] or '-')
    print('Desc    :\n  ' + b['snippet']['description'].replace('\n', '\n  '))
    if R['existing']: print('ALREADY UPLOADED as', R['existing'])
    for e in R['errs']: print('ERROR   :', e)

# ------------------------------------------------------------------ actions
def do_upload(y, R):
    from googleapiclient.errors import HttpError
    media = MediaFileUpload(R['file'], mimetype='video/mp4', chunksize=8*1024*1024, resumable=True)
    req = y.videos().insert(part='snippet,status', body=R['body'], media_body=media, notifySubscribers=True)
    resp, tries = None, 0
    while resp is None:
        try:
            st, resp = req.next_chunk()
            if st: print(f'  uploaded {int(st.progress()*100)}%', flush=True)
        except HttpError as e:
            if e.resp.status in (500, 502, 503, 504) and tries < 8:
                tries += 1; time.sleep(min(60, 2**tries + random.random())); continue
            raise
        except (ConnectionError, TimeoutError, OSError):
            if tries < 8:
                tries += 1; time.sleep(min(60, 2**tries + random.random())); continue
            raise
    return resp['id']

def playlist_add(y, title, vid, position=None):
    pid, tok = None, None
    while True:
        r = y.playlists().list(part='id,snippet', mine=True, maxResults=50, pageToken=tok).execute()
        for it in r.get('items', []):
            if it['snippet']['title'].strip().lower() == title.lower(): pid = it['id']
        tok = r.get('nextPageToken')
        if pid or not tok: break
    if not pid:
        pid = y.playlists().insert(part='snippet,status', body={'snippet': {'title': title, 'defaultLanguage': 'hi'},
                                                                'status': {'privacyStatus': 'public'}}).execute()['id']
        print('  created playlist', title, pid)
    sn = {'playlistId': pid, 'resourceId': {'kind': 'youtube#video', 'videoId': vid}}
    if position is not None:
        try:
            y.playlistItems().insert(part='snippet', body={'snippet': {**sn, 'position': position}}).execute(); return pid
        except Exception as e: print('  playlist position not accepted, adding at the end:', e)
    y.playlistItems().insert(part='snippet', body={'snippet': sn}).execute()
    return pid

def write_result(R, vid, pid):
    url = f'https://youtube.com/shorts/{vid}'
    s = R['body']['status']
    when = R['when'].strftime('%d %b %Y %H:%M IST') if R['when'] else 'now'
    line = (f'Link: {url}\nStudio: https://studio.youtube.com/video/{vid}/edit\n'
            f'Uploaded by API {datetime.datetime.now().strftime("%d %b %Y %H:%M")}; privacy={s["privacyStatus"]}; goes public: {when}'
            + (f'; playlist={pid}' if pid else ''))
    txt = R['notes_txt']
    if re.search(r'^## Result\s*$', txt, re.M):
        txt = re.sub(r'(^## Result\s*\n)(.*?)(?=^## |\Z)', lambda m: m.group(1) + line + '\n', txt, flags=re.M | re.S)
    else:
        txt = txt.rstrip() + '\n\n## Result\n' + line + '\n'
    open(R['notes'], 'w', encoding='utf-8').write(txt)
    with open(os.path.join(ROOT, 'kb/09_project_log.md'), 'a', encoding='utf-8') as f:
        f.write(f'- {datetime.date.today()} upload · {os.path.basename(os.path.dirname(os.path.dirname(R["notes"])))} → {url} '
                f'({s["privacyStatus"]}, public: {when})\n')
    return url

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['auth', 'check', 'upload', 'status', 'update'])
    ap.add_argument('project', nargs='?')
    ap.add_argument('--yes', action='store_true', help='really upload (otherwise dry run)')
    ap.add_argument('--force', action='store_true', help='upload even if the project already has a video')
    ap.add_argument('--channel', help='channel folder under channel/ (default: notes `channel:` line, else hindi)')
    a = ap.parse_args()
    if a.cmd == 'auth':
        y = yt(interactive=True); print('signed in as:', my_channel(y))
        if not CH['channel_id']: print(f'channel/{CH_NAME}/channel.json has no channel_id yet: put the id above there.'); return
        ensure_channel(y); print('OK, token saved.'); return
    if a.cmd == 'check':
        print(my_channel(yt())); return
    if not a.project: sys.exit('give the project folder, e.g. projects/2026-11-26_sati-ka-shraap-bhaag1')
    proj = os.path.abspath(a.project)
    R = build_request(proj)
    if a.cmd == 'status':
        if not R['existing']: sys.exit('no uploaded video recorded in notes/youtube.md')
        r = yt().videos().list(part='status,processingDetails,snippet', id=R['existing']).execute().get('items', [])
        print(json.dumps(r[0]['status'] if r else 'not found', indent=1), r[0].get('processingDetails', {}).get('processingStatus') if r else '')
        return
    show(R)
    if a.cmd == 'update':
        errs = [e for e in R['errs'] if not e.startswith(('file not found', 'part video is'))]
        if errs: sys.exit('Fix the errors above first.')
        if not R['existing']: sys.exit('no uploaded video recorded in notes/youtube.md Result')
        if not a.yes: print('\nDRY RUN (update', R['existing'], '). Add --yes.'); return
        from googleapiclient.http import MediaFileUpload
        y = yt(); ensure_channel(y)
        st = dict(R['body']['status'])
        if 'publishAt' not in st: st['publishAt'] = None      # explicitly clear an old schedule
        y.videos().update(part='snippet,status', body={'id': R['existing'], 'snippet': R['body']['snippet'], 'status': st}).execute()
        print('  metadata + privacy updated')
        if R['thumb']:
            try:
                y.thumbnails().set(videoId=R['existing'], media_body=MediaFileUpload(R['thumb'], mimetype='image/jpeg')).execute(); print('  thumbnail set')
            except Exception as e: print('  THUMBNAIL FAILED (custom thumbnails need a phone-verified channel):', e)
        with open(os.path.join(ROOT, 'kb/09_project_log.md'), 'a', encoding='utf-8') as f:
            f.write(f'- {datetime.date.today()} update · {os.path.basename(proj)} → {R["existing"]} ({st["privacyStatus"]}, publishAt {st.get("publishAt")})\n')
        print('DONE'); return
    if R['errs']: sys.exit('Fix the errors above first.')
    if R['existing'] and not a.force: sys.exit('Already uploaded (see notes/youtube.md Result). Use --force to upload again.')
    if not a.yes:
        print('\nDRY RUN. Nothing uploaded. Add --yes to upload.'); return
    from googleapiclient.http import MediaFileUpload
    globals()['MediaFileUpload'] = MediaFileUpload
    y = yt(); ensure_channel(y)
    print('Uploading…'); vid = do_upload(y, R); print('  video id', vid)
    if R['thumb']:
        try:
            y.thumbnails().set(videoId=vid, media_body=MediaFileUpload(R['thumb'], mimetype='image/jpeg' if R['thumb'].lower().endswith(('jpg', 'jpeg')) else 'image/png')).execute()
            print('  thumbnail set')
        except Exception as e: print('  THUMBNAIL FAILED (video is fine; custom thumbnails need a phone-verified channel):', e)
    pid = None
    if R['playlist']:
        try: pid = playlist_add(y, R['playlist'], vid, position=(R['part'] - 1) if R['part'] else None)
        except Exception as e: print('  playlist step failed (video is fine):', e)
    if R['comment'] and R['comment_text']:
        try:
            y.commentThreads().insert(part='snippet', body={'snippet': {'videoId': vid, 'topLevelComment':
                                      {'snippet': {'textOriginal': R['comment_text']}}}}).execute()
            print('  comment posted (pin it in Studio > Comments)')
        except Exception as e: print('  comment step failed (video is fine):', e)
    print('DONE', write_result(R, vid, pid))

if __name__ == '__main__':
    main()
