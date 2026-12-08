import type {Episode} from "../types";
import {CLOCK} from "./clock";
import {RAIN} from "./rain";
import {WIND} from "./wind";
import {DESERT} from "./desert";
import {FLIGHT} from "./flight";
import {ROCKET} from "./rocket";
import {EXPERT} from "./expert";

/**
 * 剧集注册表 —— 全系列唯一的内容索引
 *
 * 为什么单独一个文件而不是散在 Root.tsx 里：
 * Root 已经被拼音、识字、凑十法、微课、超级队长等几十个 Composition 占满，
 * 再加七集会让它变成谁都不想打开的文件。
 * 这里只导出数组，Root 一行展开即可，新增一集只改两处（本文件 + diagrams 注册）。
 *
 * ## 顺序即认知难度递增
 *
 * 钟表（人造机械，看得见、能拆开）
 * → 雨（自然现象，看不见但能感受）
 * → 风（同一机制的另一面：横向的气压差）
 * → 沙漠（把雨和风的条件同时否定，进入地质时间尺度）
 * → 飞机（力与平衡，需要「反作用力」这种抽象）
 * → 火箭（要先把「力气」的直觉换成「速度」的直觉，最反直觉）
 * → 专家（把「积累 + 反馈 + 时间」迁移到人身上）
 *
 * 前六集讲世界，第七集讲人。这个转场是刻意的：
 * 观众学完六个原理后，最后一次「原理」应该应用在他自己身上。
 *
 * ## 依赖关系
 *
 * 这几集之间有明确的知识依赖，不能随便调换：
 * - 沙漠第 1 章直接引用「雨的三个条件」
 * - 风第 2 章复用「热空气上升」的直觉（来自雨的上升章）
 * - 火箭第 2 章复用「一直在掉但掉不到地上」，需要先看过第 1 集对「周期」的印象
 * - 专家第 2 章直接引用「沙漠的风筛」
 *
 * 所以顺序不是审美选择，是教学顺序。
 */
export const EPISODES: readonly Episode[] = [
  CLOCK,
  RAIN,
  WIND,
  DESERT,
  FLIGHT,
  ROCKET,
  EXPERT,
];

export {CLOCK, RAIN, WIND, DESERT, FLIGHT, ROCKET, EXPERT};
