import cv2, numpy as np
a=cv2.imread('src/s13.png',cv2.IMREAD_GRAYSCALE); b=cv2.imread('src/s14.png',cv2.IMREAD_GRAYSCALE)
A=a[6200:6850, 0:7800]; B=b[0:800, 0:7800]
sift=cv2.SIFT_create(nfeatures=20000)
ka,da=sift.detectAndCompute(A,None); kb,db=sift.detectAndCompute(B,None)
m=cv2.BFMatcher().knnMatch(db,da,k=2)
good=[x for x,y in m if x.distance<0.7*y.distance]
print(len(ka),len(kb),len(good))
pb=np.float32([kb[g.queryIdx].pt for g in good]); pa=np.float32([ka[g.trainIdx].pt for g in good]); pa[:,1]+=6200
M,inl=cv2.estimateAffinePartial2D(pb,pa,ransacReprojThreshold=3,maxIters=20000,confidence=0.999)
print(M, inl.sum())
ang=np.degrees(np.arctan2(M[1,0],M[0,0])); sc=np.hypot(M[0,0],M[1,0]); print('angle',ang,'scale',sc)
err=np.linalg.norm((pb[inl.ravel()==1]@M[:,:2].T+M[:,2])-pa[inl.ravel()==1],axis=1); print('rms',np.sqrt((err**2).mean()))
xs=pa[inl.ravel()==1][:,0]; print('x spread',xs.min(),xs.max())
np.save('/home/claude/dp/M14to13.npy',M)
