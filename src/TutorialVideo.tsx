import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from 'remotion';

const CODE_SNIPPET = `function App() {
  const [count, setCount] = React.useState(0);
  return <button onClick={() => setCount(count + 1)}>点击: {count}</button>;
}`;

export const TutorialVideo: React.FC = () => {
  // 1. 获取当前渲染到第几帧，以及视频帧率（通常为 30fps）
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // ================= 动画一：代码打字机效果 =================
  // 假设每 1.5 帧敲出 1 个字符
  const charsShown = Math.floor(frame / 1.5);
  const visibleCode = CODE_SNIPPET.slice(0, charsShown);
  const isTypingFinished = charsShown >= CODE_SNIPPET.length;

  // 模拟终端光标每 15 帧闪烁一次
  const cursorOpacity = Math.floor(frame / 15) % 2 === 0 ? 1 : 0;

  // 计算打字机敲完代码刚好结束时的帧数（约第 186 帧）
  const typingEndFrame = Math.ceil(CODE_SNIPPET.length * 1.5);

  // ================= 动画二：知识点卡片弹性弹出 =================
  // 等代码敲完后（延迟 10 帧）再触发弹簧动画
  const cardSpring = spring({
    frame: frame - (typingEndFrame + 10),
    fps,
    config: {
      damping: 12,   // 阻尼：越小回弹越明显
      stiffness: 120, // 刚度：越大弹出越快
    },
  });

  // 将 0 -> 1 的弹簧进度映射为缩放比例和透明度的变化
  const cardScale = interpolate(cardSpring, [0, 1], [0.8, 1]);
  const cardOpacity = interpolate(cardSpring, [0, 1], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0f172a',
        padding: 80,
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* 上半部分：模拟代码编辑器窗口 */}
      <div
        style={{
          width: '100%',
          maxWidth: 1100,
          backgroundColor: '#1e293b',
          borderRadius: 16,
          padding: 36,
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
          border: '1px solid #334155',
        }}
      >
        {/* 窗口顶部红黄绿三点 */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
          <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#ef4444' }} />
          <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#eab308' }} />
          <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#22c55e' }} />
        </div>

        {/* 代码文本区域 */}
        <pre
          style={{
            margin: 0,
            color: '#38bdf8',
            fontSize: 28,
            lineHeight: 1.6,
            fontFamily: 'Consolas, Monaco, monospace',
            whiteSpace: 'pre-wrap',
          }}
        >
          {visibleCode}
          {/* 未敲完前显示闪烁光标 */}
          {!isTypingFinished && (
            <span style={{ opacity: cursorOpacity, color: '#f8fafc' }}>▋</span>
          )}
        </pre>
      </div>

      {/* 下半部分：重点解析提示卡片（代码敲完后弹性弹出） */}
      <div
        style={{
          marginTop: 48,
          width: '100%',
          maxWidth: 1100,
          backgroundColor: '#2563eb',
          color: '#ffffff',
          borderRadius: 16,
          padding: '28px 36px',
          boxShadow: '0 15px 35px rgba(37, 99, 235, 0.4)',
          opacity: cardOpacity,
          transform: `scale(${cardScale})`,
        }}
      >
        <div style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 8 }}>
          💡 核心知识点：useState 状态驱动
        </div>
        <div style={{ fontSize: 20, color: '#dbeafe', lineHeight: 1.5 }}>
          每次调用 setCount 修改状态时，React 会自动触发当前组件函数重新执行，并把最新的 count 渲染到页面上。
        </div>
      </div>
    </AbsoluteFill>
  );
};