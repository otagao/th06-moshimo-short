import {Config} from '@remotion/cli/config';

// GPUなし環境：ソフトウェアWebGL
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setBrowserExecutable(process.env.CHROME_PATH ?? '/usr/bin/google-chrome');
// 1つのブラウザ内で複数タブが swangle を使うと、下半分が上半分の複製になるコマが出る → 並列は別プロセスで行う
Config.setConcurrency(1);
