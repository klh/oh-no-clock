import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
rng=np.random.default_rng(42)
rate=44100
t=np.arange(rate*64)/rate
def noise(lo,hi):
    y=sosfilt(butter(2,[lo,hi],fs=rate,btype='bandpass',output='sos'),rng.normal(size=t.size))
    return y/y.std()
air=noise(65,350)
stereo=[]
for side in [-1,1]:
    swell=(.5+.45*np.sin(t*.73+1.6*np.sin(.22*t)+side*.17))**2
    y=.32*air+.23*noise(90,490)+(.07+.19*swell)*noise(450,3400)+.03*noise(2900,7800)
    for start,hz,pan in [(9,2050,1),(24,1660,-1),(46,2250,1)]:
        for i in range(3):
            u=np.arange(7000)/rate
            p=int((start+i*.26)*rate)
            y[p:p+len(u)]+=.13*(1+.4*pan*side)*np.hanning(len(u))**2*np.sin(2*np.pi*((hz+i*100)*u+1300*u*u+14*np.sin(22*u)))
    y[:rate*4]=y[:rate*4]*np.sin(t[:rate*4]*np.pi/8)+y[-rate*4:]*np.cos(t[:rate*4]*np.pi/8)
    stereo.append(y[:-rate*4])
write('studio/shore.wav',rate,(np.array(stereo).T*4600).astype('int16'))
