#!/usr/bin/env python3
"""Instagram Reels uploader for Your Channel (@your_instagram, Hindi videos only; owner 5 Dec 2026).
Uses the "Instagram API with Instagram Login" (graph.instagram.com) + resumable upload of the ORIGINAL file
(no compression, same file as YouTube). Needs a Creator/Business IG account (done 5 Dec) and a Meta app token.

  python tools/ig_upload.py token <ACCESS_TOKEN>        # one time: save the token from the Meta app dashboard
  python tools/ig_upload.py check                       # which IG account the token belongs to (+ refreshes it)
  python tools/ig_upload.py post projects/<slug>        # DRY RUN: shows file + caption
  python tools/ig_upload.py post projects/<slug> --yes  # really post the Reel
  python tools/ig_upload.py list                        # Hindi projects + their IG status

Video file = notes/youtube.md ## Upload `file:` (same as YouTube).
Caption = notes/instagram.md ## Caption if it exists, else built from youtube.md ## Description
(YouTube links -> "Poori series YouTube par: link in bio"). Result is written to notes/instagram.md ## Result.
Safety: never re-posts a project that already has an IG media id (use --force); refuses if the token's username
is not channel.json "instagram".
"""
import sys, os, re, json, time, argparse
import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CH = json.load(open(os.path.join(ROOT, 'channel/hindi/channel.json')))
TOKEN = os.path.join(ROOT, 'channel/hindi/secrets/ig_token.json')
IG_ID = CH.get('instagram_id', '')
API_IG = 'https://graph.instagram.com/v23.0'      # Instagram-login tokens (IGAA...)
API_FB = 'https://graph.facebook.com/v23.0'       # Unified / Facebook-login-for-business tokens (EAA...), never expire
API = API_IG
RUPLOAD = 'https://rupload.facebook.com/ig-api-upload/v23.0'
WANT_USER = CH.get('instagram', 'your_instagram')


def load_tok():
    if not os.path.exists(TOKEN):
        sys.exit('No token yet. Run: python tools/ig_upload.py token <ACCESS_TOKEN>')
    return json.load(open(TOKEN))


def save_tok(t):
    os.makedirs(os.path.dirname(TOKEN), exist_ok=True)
    json.dump(t, open(TOKEN, 'w'), indent=1)
    os.chmod(TOKEN, 0o600)


def call(method, url, **kw):
    r = requests.request(method, url, timeout=600, **kw)
    try:
        j = r.json()
    except Exception:
        j = {'raw': r.text}
    if r.status_code >= 400 or 'error' in j:
        sys.exit(f'API error {r.status_code}: {json.dumps(j, ensure_ascii=False)[:800]}')
    return j


def is_fb(tok):
    return not tok['access_token'].startswith('IG')


def me(tok):
    global API
    if is_fb(tok):
        API = API_FB
        j = call('GET', f'{API}/{IG_ID}', params={'fields': 'id,username,media_count', 'access_token': tok['access_token']})
        j['user_id'] = j['id']
        return j
    API = API_IG
    return call('GET', f'{API}/me', params={'fields': 'user_id,username,account_type,media_count',
                                            'access_token': tok['access_token']})


def refresh(tok):
    """Long-lived tokens last 60 days; refreshing (allowed after 24 h) gives a fresh 60 days."""
    if is_fb(tok) or time.time() - tok.get('refreshed', 0) < 86400:
        return tok
    j = call('GET', 'https://graph.instagram.com/refresh_access_token',
             params={'grant_type': 'ig_refresh_token', 'access_token': tok['access_token']})
    tok.update(access_token=j['access_token'], refreshed=time.time(), expires_in=j.get('expires_in'))
    save_tok(tok)
    return tok


def section(text, name):
    m = re.search(rf'(?ms)^## {re.escape(name)}\s*\n(.*?)(?=^## |\Z)', text)
    return m.group(1).strip() if m else ''


def project_info(proj):
    yt = open(os.path.join(proj, 'notes/youtube.md'), encoding='utf-8').read()
    m = re.search(r'(?m)^file:\s*(\S.*)$', section(yt, 'Upload'))
    if not m:
        sys.exit('no `file:` in notes/youtube.md ## Upload')
    f = os.path.join(proj, m.group(1).strip())
    ig_path = os.path.join(proj, 'notes/instagram.md')
    ig = open(ig_path, encoding='utf-8').read() if os.path.exists(ig_path) else ''
    cap = section(ig, 'Caption')
    if not cap:
        lines, linked = [], False
        for ln in section(yt, 'Description').splitlines():
            if re.search(r'youtu\.?be', ln):
                linked = True
                continue
            lines.append(ln)
        cap = '\n'.join(lines).strip()
        if linked:
            cap = cap.replace('#', '\nPoori series YouTube par: link in bio 👆\n\n#', 1) if '#' in cap \
                else cap + '\n\nPoori series YouTube par: link in bio 👆'
    cap = re.sub(r'(?i)#shorts?\b', '#reels', cap)
    if len(cap) > 2200:
        sys.exit(f'caption too long ({len(cap)} > 2200)')
    if len(re.findall(r'#\w', cap)) > 5:
        sys.exit('more than 5 hashtags (Instagram limit since Dec 2025)')
    res = re.search(r'(?m)^media_id:\s*(\d+)', ig)
    cm = re.search(r'(?m)^cover:\s*(\S.*)$', section(ig, 'Upload'))
    cover = os.path.join(proj, cm.group(1).strip()) if cm else None
    om = re.search(r'(?m)^cover_ms:\s*(\d+)', section(ig, 'Upload'))
    if om:   # frame cover (owner 6 Dec: no external image host); designed cover = cover_file, set by hand in the app
        cover = int(om.group(1))
    if isinstance(cover, str) and not os.path.exists(cover):
        sys.exit('cover not found: ' + cover)
    return f, cap, ig_path, ig, (res.group(1) if res else None), cover


def host_cover(path):
    """The API takes a cover only as a public URL: put the JPG on litterbox (catbox) for 1 hour, then it deletes itself."""
    with open(path, 'rb') as fh:
        r = requests.post('https://litterbox.catbox.moe/resources/internals/api.php',
                          data={'reqtype': 'fileupload', 'time': '1h'},
                          files={'fileToUpload': (os.path.basename(path), fh, 'image/jpeg')}, timeout=120)
    url = r.text.strip()
    if r.status_code != 200 or not url.startswith('https://'):
        sys.exit(f'cover hosting failed: {r.status_code} {r.text[:200]}')
    return url


def post(proj, yes, force):
    f, cap, ig_path, ig, done, cover = project_info(proj)
    size = os.path.getsize(f)
    print(f'file:    {os.path.relpath(f, ROOT)}  ({size / 1e6:.1f} MB, original, no re-encode)')
    print(f'cover:   {("video frame at %d ms" % cover) if isinstance(cover, int) else os.path.relpath(cover, ROOT) if cover else "(none: first frame)"}')
    print(f'caption ({len(cap)} chars):\n----\n{cap}\n----')
    if done and not force:
        sys.exit(f'already posted (media_id {done}); use --force to post again')
    if not yes:
        print('DRY RUN. Add --yes to post.')
        return
    tok = refresh(load_tok())
    who = me(tok)
    if who['username'].lower() != WANT_USER.lower():
        sys.exit(f"token is for @{who['username']}, expected @{WANT_USER}")
    uid = who['user_id']
    data = {'media_type': 'REELS', 'upload_type': 'resumable', 'caption': cap,
            'share_to_feed': 'true', 'access_token': tok['access_token']}
    if isinstance(cover, int):
        data['thumb_offset'] = str(cover)
    elif cover:
        data['cover_url'] = host_cover(cover)
        print('cover hosted (1 h):', data['cover_url'])
    c = call('POST', f'{API}/{uid}/media', data=data)
    cid = c['id']
    print('container', cid, '- uploading...')
    with open(f, 'rb') as fh:
        call('POST', f'{RUPLOAD}/{cid}', data=fh, headers={
            'Authorization': f"OAuth {tok['access_token']}", 'offset': '0', 'file_size': str(size)})
    for _ in range(120):   # up to 20 min of processing
        s = call('GET', f'{API}/{cid}', params={'fields': 'status_code,status',
                                                 'access_token': tok['access_token']})
        print('  status:', s.get('status_code'))
        if s.get('status_code') == 'FINISHED':
            break
        if s.get('status_code') in ('ERROR', 'EXPIRED'):
            sys.exit(f'processing failed: {s}')
        time.sleep(10)
    else:
        sys.exit('processing timed out; container ' + cid)
    p = call('POST', f'{API}/{uid}/media_publish', data={'creation_id': cid,
                                                         'access_token': tok['access_token']})
    mid = p['id']
    link = call('GET', f'{API}/{mid}', params={'fields': 'permalink',
                                               'access_token': tok['access_token']}).get('permalink', '')
    if not ig:
        ig = f'# Instagram: @{WANT_USER}\n\n## Caption\n{cap}\n'
    ig = re.sub(r'(?ms)^## Result.*', '', ig).rstrip() + \
        f"\n\n## Result\nmedia_id: {mid}\nlink: {link}\nposted: {time.strftime('%Y-%m-%d %H:%M')}\n"
    open(ig_path, 'w', encoding='utf-8').write(ig)
    print('POSTED', link)


def hindi_projects():
    out = []
    for d in sorted(os.listdir(os.path.join(ROOT, 'projects'))):
        p = os.path.join(ROOT, 'projects', d, 'notes/youtube.md')
        if os.path.exists(p) and not re.search(r'(?m)^channel:\s*english', open(p, encoding='utf-8').read()):
            out.append(os.path.join(ROOT, 'projects', d))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['token', 'check', 'post', 'list'])
    ap.add_argument('arg', nargs='?')
    ap.add_argument('--yes', action='store_true')
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    if a.cmd == 'token':
        if not a.arg:
            sys.exit('give the token')
        save_tok({'access_token': a.arg.strip(), 'refreshed': 0})
        print(me(load_tok()))
    elif a.cmd == 'check':
        print(me(refresh(load_tok())))
    elif a.cmd == 'post':
        post(a.arg.rstrip('/'), a.yes, a.force)
    else:
        for p in hindi_projects():
            ig = os.path.join(p, 'notes/instagram.md')
            st = 'posted' if os.path.exists(ig) and 'media_id:' in open(ig).read() else '-'
            print(f'{st:7} {os.path.basename(p)}')


if __name__ == '__main__':
    main()
