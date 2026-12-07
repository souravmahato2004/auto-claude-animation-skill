import numpy as np, json
L=[l.strip() for l in open('lines.txt') if l.strip()]
g=np.load('gaps.npy'); start=0.05; end=80.32
cands=[(s,e) for s,e in g if s>1 and e<80]
c=np.array([len(l.replace(' ','')) for l in L],float); rate=(end-start)/c.sum()
n=len(L); m=len(cands)
INF=1e9
# dp[k][j]: best cost with line k ending at cand j
pts=[(start,start)]+cands
best={}
def cost(t0,t1,k): d=t1-t0; return ((d-c[k]*rate)/(c[k]*rate))**2
import functools
@functools.lru_cache(None)
def f(k,j):
  # line k starts at pts[j][1]; returns min cost for lines k..n-1
  t0=pts[j][1]
  if k==n-1: return (cost(t0,end,k),())
  bestv=(INF,())
  for jj in range(j+1,len(pts)):
    s,e=pts[jj]; gl=e-s
    v=cost(t0,s,k)-0.6*gl
    r=f(k+1,jj); tot=v+r[0]
    if tot<bestv[0]: bestv=(tot,(jj,)+r[1])
  return bestv
v,path=f(0,0)
bounds=[pts[j] for j in path]
st=[start]+[b[1] for b in bounds]; en=[b[0] for b in bounds]+[end]
out=[]
for i,l in enumerate(L):
  ws=l.split(); wl=np.array([len(w) for w in ws],float); d=en[i]-st[i]
  t=st[i]+np.concatenate([[0],np.cumsum(wl)[:-1]])/wl.sum()*d
  out.append(dict(i=i+1,start=round(st[i],2),end=round(en[i],2),text=l,words=[[w,round(float(x),2)] for w,x in zip(ws,t)]))
  print(f"{i+1:2d} {st[i]:5.2f}-{en[i]:5.2f} ({d:4.1f}s) {l[:70]}")
json.dump(out,open('timing.json','w'),ensure_ascii=False,indent=1)
