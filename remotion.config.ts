import {Config} from '@remotion/cli/config';

// GPUなし環境：ソフトウェアWebGL
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setBrowserExecutable(process.env.CHROME_PATH ?? '/usr/bin/google-chrome');
