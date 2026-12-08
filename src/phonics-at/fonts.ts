import {loadFont} from "@remotion/google-fonts/Fredoka";

// 圆润无衬线英文字体，渲染前自动阻塞等待字体就绪
const {fontFamily} = loadFont("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export {fontFamily};
