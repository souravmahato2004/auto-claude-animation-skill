import json, numpy as np
T=json.load(open('timing.json')); g=np.load('gaps.npy')
for L in T:
    s,e=L['start'],L['end']
    ig=[(a,b) for a,b in g if a>s+.1 and b<e-.1]
    regs=[]; c=s
    for a,b in ig: regs.append((c,a)); c=b
    regs.append((c,e))
    ws=[w for w,_ in L['words']]; wl=np.array([len(w)+1 for w in ws],float)
    speech=sum(b-a for a,b in regs)
    # map cumulative char fraction -> speech time -> real time
    cum=np.concatenate([[0],np.cumsum(wl)[:-1]])/wl.sum()*speech
    def real(x):
        for a,b in regs:
            if x<=b-a: return a+x
            x-=b-a
        return e
    L['words']=[[w,round(real(x),2)] for w,x in zip(ws,cum)]
    L['regions']=[(round(a,2),round(b,2)) for a,b in regs]
json.dump(T,open('timing.json','w'),ensure_ascii=False,indent=1)
keys={1:['Nepal','Sati','shraapit'],2:['400','dardnaak'],3:['Kathmandu,','Kantipur','Malla'],4:['Kaji','shaktishaali','mantri'],5:['Tibet','vyaparik','samriddh'],6:['safalta','khatra'],7:['Darbar','taakat','pasand'],8:['Raja','shak','swatantra'],9:['sachchai','Tibet','wapas'],10:['andaaza','rajya','maut'],11:['aadesh','mrityudand'],12:['asli','shuru'],13:['pati','anyaay','patni','shraap','Nepal','yaad']}
for L in T:
    print(L['i'],L['regions'],[ (w,t) for w,t in L['words'] if w.strip('.,?') in [k.strip(',') for k in keys[L['i']]]])
