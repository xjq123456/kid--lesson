import React from "react";
import {Audio, random, staticFile} from "remotion";
import type {Challenge, LessonTheme} from "../../micro-lesson/types";
import {type CelebrationProps} from "./shared";
import {RocketLaunch} from "./RocketLaunch";
import {DinoHatch} from "./DinoHatch";
import {RobotPowerUp} from "./RobotPowerUp";
import {BalloonPop} from "./BalloonPop";
import {MagicChest} from "./MagicChest";
import {FireworksShow} from "./FireworksShow";

export type CelebrationId = "rocket" | "dino" | "robot" | "balloon" | "chest" | "fireworks";

/** 普通关动画池（烟花留给终极关） */
const NORMAL_POOL: readonly CelebrationId[] = ["rocket", "dino", "robot", "balloon", "chest"];

/** 高燃池：终极 Boss 关固定从这里抽取（烟花优先） */
const BOSS_POOL: readonly CelebrationId[] = ["fireworks", "rocket", "balloon"];

const RENDERERS: Record<CelebrationId, React.FC<CelebrationProps>> = {
  rocket: RocketLaunch,
  dino: DinoHatch,
  robot: RobotPowerUp,
  balloon: BalloonPop,
  chest: MagicChest,
  fireworks: FireworksShow,
};

/**
 * 确定性盲盒抽取：
 * - seed = `celebration:<lessonId>:<level>`，用 Remotion random() 生成索引，
 *   同一教案同一关永远抽到同一动画，跨课自动换新彩蛋；
 * - 普通关（第 1、2 关）从普通池抽取且不与本课已抽过的重复；
 * - 终极关（≥ 第 3 关）从高燃池抽取，并避开本课已用过的动画。
 */
export const pickCelebrations = (lessonId: string, levelCount: number): CelebrationId[] => {
  const picks: CelebrationId[] = [];

  for (let level = 1; level <= levelCount; level++) {
    const pool = level >= 3 ? BOSS_POOL : NORMAL_POOL;
    let candidates = pool.filter((id) => !picks.includes(id));
    if (candidates.length === 0) {
      candidates = [...pool];
    }
    const index = Math.floor(random(`celebration:${lessonId}:${level}`) * candidates.length);
    picks.push(candidates[index]);
  }

  return picks;
};

/**
 * 过关庆祝出口组件：按 lessonId + challenge.level 盲盒抽取并渲染，
 * 音效接口（challenge.sfxFile）为空则静默跳过。
 */
export const LevelCelebration: React.FC<{
  readonly challenge: Challenge;
  readonly lessonId: string;
  readonly theme: LessonTheme;
}> = ({challenge, lessonId, theme}) => {
  const picks = pickCelebrations(lessonId, challenge.level);
  const Renderer = RENDERERS[picks[challenge.level - 1]];
  const sfx = challenge.sfxFile
    ? challenge.sfxFile.startsWith("http")
      ? challenge.sfxFile
      : staticFile(challenge.sfxFile)
    : "";

  return (
    <>
      <Renderer message={challenge.celebrationText} theme={theme} />
      {sfx ? <Audio src={sfx} /> : null}
    </>
  );
};
