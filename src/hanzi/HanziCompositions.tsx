import React from "react";
import {Composition} from "remotion";
import manifest from "./audio-manifest.json";
import {HANZI_SCRIPTS} from "./scripts";
import {makeHanziVideo} from "./HanziVideo";
import type {AudioManifest} from "../explain/types";

/**
 * 12 条识字视频的注册。
 *
 * 每字一条独立视频（用户选择），所以这里是 12 个 Composition，各自有自己的时长。
 * 时长由 buildTimeline 从真实音频时长推导——改文案或改停顿，
 * 时长自动变，不需要手动改任何数字。
 */
const MANIFEST = manifest as AudioManifest;

/** 单字视频：时长在模块加载时算好，供 Composition 使用 */
const VIDEOS = HANZI_SCRIPTS.map((script, index) =>
  makeHanziVideo(script, index, MANIFEST),
);

export const HanziCompositions: React.FC = () => {
  return (
    <>
      {HANZI_SCRIPTS.map((script, index) => {
        const {component, durationInFrames} = VIDEOS[index];
        return (
          <Composition
            key={script.slug}
            id={`Hanzi-${String(index + 1).padStart(2, "0")}-${script.slug}`}
            component={component}
            durationInFrames={durationInFrames}
            fps={30}
            width={1920}
            height={1080}
          />
        );
      })}
    </>
  );
};
