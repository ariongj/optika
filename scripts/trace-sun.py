"""Offline catalogue calibration. Run from repository root (numpy + opencv-python-headless).
The traced right lens is mirrored across the bridge. All dimensions are visual estimates.
--proof emits a local inspection sheet; no pictures or customer data go into the runtime table.
"""
from pathlib import Path
import json, re, sys
import cv2 as cv
import numpy as np

ROOT = Path('public/images/p')
N = 128
def smooth(p, times=1):
    for _ in range(times):
        p = (np.roll(p,1,0)+np.roll(p,-1,0)+2*p)/4
    return p

def trace(im, n):
    # The shop photos share the same 640px crop. Trace the strongest coherent
    # inner boundaries in polar coordinates, rather than the cast shadow / arms.
    cx,cy,rx,ry = centres.get(n, (458,427,101,76))
    samples = np.arange(.56,1.49,.01)
    angles = np.arange(N)*np.pi*2/N
    offset = np.c_[rx*np.cos(angles), -ry*np.sin(angles)]
    grid = (np.array([cx,cy]) + samples[None,:,None]*offset[:,None]).astype('float32')
    blur = cv.GaussianBlur(im,(5,5),1.2)
    strip = cv.remap(blur, grid, None, cv.INTER_LINEAR).astype(float)
    grad = np.linalg.norm(strip[:,4:]-strip[:,:-4],axis=2)
    score = np.pad(np.sqrt(np.minimum(grad,95)),((0,0),(2,2)))
    score -= 12*(samples-1)**2
    if n not in wires:
        # A second edge after the rim is usually the paper background.
        score -= np.maximum(0,strip.mean(2)-165)/27
        score -= 5*(samples-1)
    # Periodic minimum-cost contour: penalize implausible changes in radius.
    cost = .065*(np.arange(len(samples))[:,None]-np.arange(len(samples)))**2
    dp = np.zeros(len(samples))
    prev = []
    for row in np.tile(score,(3,1)):
        choices = dp[:,None]-cost
        prev.append(choices.argmax(0))
        dp = choices.max(0)+row
    k = dp.argmax()
    path = []
    for step in prev[::-1]:
        path.append(k)
        k = step[k]
    outline = grid[np.arange(N),path[::-1][N:2*N]]
    # Remove isolated glints and soften the corners at sub-frame scale.
    return smooth(cv.convexHull(outline,clockwise=True).reshape(-1,2), 1)

wires = {33,34,35,36,37,56,57,63,66,72,76,77,80,86,88,89,90,91,92,93,94,95,97,98,99}
centres = {15:(452,409,92,72),17:(467,405,101,85),18:(446,411,100,72),25:(453,415,96,74),
           34:(464,398,110,96),38:(456,422,86,53),39:(449,435,90,57),40:(460,424,90,59),
           44:(455,414,107,67),45:(453,424,91,63),46:(453,424,93,62),48:(447,425,93,58),
           49:(453,421,92,48),52:(456,412,95,56),58:(455,417,94,64),60:(455,434,90,60),
           62:(450,419,89,64),67:(448,438,87,53),68:(454,405,92,76),70:(453,425,92,59),
           71:(458,431,95,62),74:(445,442,88,48),81:(459,407,103,79),86:(452,393,105,87),
           92:(462,403,103,80),100:(460,421,92,74)}
# Oblique-only and folded styles. Clockwise landmarks from the visible lens,
# de-skewed by hand, in a 100 by 100 box (origin upper left, +x toward ear).
cat = [(0,31),(10,16),(46,7),(84,0),(98,4),(100,19),(93,63),(79,87),(59,100),(32,97),(15,79),(4,52)]
round_cat = [(0,34),(9,15),(30,6),(62,0),(92,5),(100,24),(95,59),(84,86),(63,99),(37,100),(17,86),(5,61)]
square = [(0,24),(7,9),(28,3),(72,0),(94,4),(100,16),(97,62),(91,85),(77,96),(40,100),(20,95),(9,78)]
wayfarer = [(0,24),(6,11),(19,6),(53,1),(86,0),(98,8),(100,30),(94,65),(82,87),(59,99),(33,100),(16,89),(7,64)]
manual = {
    1:(53,42,16,cat), 2:(52,34,18,[(0,30),(8,16),(40,7),(89,0),(100,8),(97,48),(90,80),(79,94),(43,100),(16,94),(6,74)]),
    3:(58,47,17,[(0,32),(12,17),(57,4),(93,0),(100,12),(98,62),(95,90),(83,100),(47,97),(21,86),(7,67)]),
    4:(53,38,17,cat),5:(54,42,17,round_cat),6:(54,42,17,round_cat),
    7:(53,32,18,[(0,46),(7,20),(27,5),(64,0),(88,6),(99,28),(100,54),(89,83),(68,97),(34,100),(14,88),(4,69)]),
    8:(56,43,15,wayfarer),9:(56,43,15,wayfarer),10:(56,43,15,wayfarer),
    24:(52,40,17,square),47:(55,40,17,square),50:(54,35,17,[(0,49),(9,25),(38,9),(76,0),(95,6),(100,25),(93,53),(75,80),(52,98),(23,100),(6,80)]),
    102:(54,41,17,square),
}
# Traced locally over the reference where a reflection or the nose cutout
# breaks the convex boundary. The Wings shield uses a single joined loop in 3D.
hand = {35:[(0,32),(14,1),(19,0),(86,0),(100,27),(98,64),(81,96),(74,99),(25,100),(18,96),(4,73)],
        49:[(0,41),(13,22),(40,7),(67,0),(91,2),(100,13),(98,44),(92,62),(68,89),(47,100),(19,97),(7,85)],
        61:[(0,30),(5,14),(19,5),(45,1),(76,0),(91,5),(99,17),(100,36),(94,63),(82,86),(63,98),(36,100),(18,91),(6,66)],
        69:[(0,44),(3,24),(12,13),(31,6),(72,0),(88,1),(97,10),(100,32),(95,59),(80,88),(66,98),(34,100),(18,95),(6,76)],
        81:[(0,21),(2,10),(10,6),(55,1),(89,0),(97,9),(100,21),(90,84),(85,93),(80,96),(41,100),(32,99),(26,94),(6,48)],
        93:[(0,22),(5,9),(17,3),(57,0),(81,2),(93,7),(100,22),(96,72),(89,89),(75,98),(37,100),(22,96),(14,83),(2,42)],
        100:[(0,31),(5,16),(17,7),(35,2),(60,0),(80,2),(94,9),(100,22),(99,40),(94,65),(81,86),(63,97),(38,100),(21,95),(8,78),(2,55)],
        101:[(0,1),(54,1),(87,0),(95,3),(100,14),(100,49),(96,78),(91,87),(75,96),(46,100),(34,97),(25,90),(17,75),(9,52),(7,46),(4,42),(0,41)]}
wires.add(101)
proof = np.full((15*134, 6*218,3),245,np.uint8)

def sample(p, closed=True):
    p = np.array(p,float)
    if closed:
        p = np.vstack([p,p[0]])
    distance = np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    t = np.linspace(0,distance[-1],32,endpoint=not closed)
    p = np.column_stack([np.interp(t,distance,a) for a in p.T])
    if closed:
        p = smooth(p,1)
    return (p-p.min(0))/np.ptp(p,axis=0)

def record(n,w,h,gap,p):
    return [n,w,h,gap,np.rint(1000*sample(p,n!=101)).astype(int).ravel().tolist()]

# Levelled lens seats, in the 640px reference photos. D011 is reconstructed
# from the nearer lens in the oblique view, with perspective removed. Retain
# the spacing of the landmarks, especially around the flat cheeks and brow.
seats = {
    11: (55,46,18,[(0,24),(2,15),(9,8),(23,4),(47,0),(68,0),(83,4),(93,10),(98,22),(100,38),(100,65),(98,78),(90,92),(82,99),(69,100),(46,98),(30,94),(19,84),(9,67),(2,48)]),
    13: (54,42,18,[(367,379),(370,365),(378,352),(396,341),(423,335),(466,332),(512,331),(542,334),(558,342),(565,355),(568,377),(566,408),(561,433),(551,454),(536,470),(511,480),(477,487),(443,489),(418,486),(400,478),(385,459),(374,434),(367,402)]),
    16: (53,39,19,[(360,388),(364,374),(377,363),(397,358),(438,354),(478,352),(522,353),(550,356),(561,362),(565,379),(563,410),(557,440),(548,463),(528,483),(503,494),(470,499),(434,501),(411,498),(394,486),(379,462),(368,432),(361,404)]),
    18: (50,36,20,[(355,390),(360,375),(375,363),(402,354),(442,349),(486,346),(518,347),(536,352),(545,363),(546,382),(541,415),(534,443),(523,459),(508,468),(478,479),(451,485),(426,486),(404,483),(386,471),(370,448),(360,424),(355,406)]),
    19: (55,37,13,[(986,378),(991,366),(1004,358),(1029,354),(1072,352),(1122,353),(1154,354),(1176,360),(1190,370),(1198,386),(1198,415),(1192,451),(1183,470),(1168,480),(1138,488),(1100,492),(1076,492),(1051,487),(1033,476),(1016,454),(1000,425),(989,400)]),
    33: (52,43,24,[(367,394),(371,372),(379,359),(393,348),(414,342),(445,338),(489,337),(522,339),(544,344),(559,356),(566,370),(568,395),(566,421),(561,440),(552,455),(530,476),(512,485),(487,489),(452,490),(432,488),(416,480),(397,461),(380,437),(371,417)]),
}

def main():
    rows = {n:record(n,*v) for n,v in manual.items()}
    for j,n in enumerate(sorted(set(range(1,102))-manual.keys()-seats.keys())):
        im = cv.imread(str(next(ROOT.glob(f'*-d{n:03}-1-sm.webp'))))
        loop = trace(im,n)
        # Use the opposite lens centre for roll and bridge spacing. Don't let
        # foreshortening of one side determine the shape of both.
        left = trace(cv.flip(im,1),n)
        centre = lambda a:(a.min(0)+a.max(0))/2
        dx = centre(loop)[0]+centre(left)[0]-639
        slope = (centre(loop)[1]-centre(left)[1])/dx
        flat = loop - centre(loop)
        flat[:,1] -= flat[:,0]*np.clip(slope,-.1,.1)
        width,height = np.ptp(flat,axis=0)
        w = int(np.clip(round(width/3.88),48,60))
        gap = int(np.clip(round((dx-width)/3.88),14,23))
        h = int(np.clip(round(height*w/width),28,52))
        if n==49: w,h,gap = 50,29,19
        if n==101: w,h,gap = 57,46,14
        rows[n] = record(n,w,h,gap,hand.get(n,flat))
        if n in hand and n!=49:
            # Retain machined flats, short bevels and the shield saddle.
            rows[n][-1] = (np.array(hand[n])*10).ravel().tolist()
        cv.polylines(im,[loop.astype('int32')],True,(20,226,255),2,cv.LINE_AA)
        x,y = j%6*218, j//6*134
        proof[y:y+134,x:x+218] = cv.resize(im[275:533,280:],(218,134))
        cv.putText(proof,str(n),(x+2,y+15),cv.FONT_HERSHEY_SIMPLEX,.46,(0,0,230),1,cv.LINE_AA)
    for n,(w,h,gap,points) in seats.items():
        p = np.asarray(points, float)
        contour = np.rint(1000*(p-p.min(0))/np.ptp(p,axis=0)).astype(int)
        rows[n] = [n,w,h,gap,contour.ravel().tolist()]
    if '--proof' in sys.argv:
        cv.imwrite('../calibration.jpg',proof)
    keys = re.findall(r"slug: '([^']+)', sku: 'MV-D(\d+)'",Path('src/data/frames.ts').read_text('utf8'))
    assert len(keys)==len(rows)==102
    data = ',\n'.join('  "p-'+key+'": '+json.dumps(rows[int(num)],separators=(',',':')) for key,num in keys)
    Path('src/site/tryon/sunContours.json').write_text('{\n'+data+'\n}\n',encoding='utf8')

if __name__ == '__main__':
    main()
