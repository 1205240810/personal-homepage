/* oxlint-disable nextjs/no-html-link-for-pages -- Preserve independent reading and game sessions. */
'use client';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { Horizon } from './horizon';
import './journey.css';

const years = [
  {
    year: '2019',
    place: '深圳技术大学',
    headline: '从物联网工程出发',
    prose:
      '2019 年开始本科阶段的学习。后来写下的训练笔记里，最早的一篇，记的是大一结束后想要改变的事。',
    link: '第一篇旧文',
    href: '/posts/cnblogs-13693028',
  },
  {
    year: '2020',
    place: 'ACM 校集训队',
    headline: '开一本训练笔记',
    prose:
      '9 月，开始担任校集训队助理教练，也在博客园写下了《告别过去，新的开始。》。这一年冬天，整理了最短路算法。',
    link: '读最短路笔记',
    href: '/posts/cnblogs-14100659',
  },
  {
    year: '2021',
    place: 'ACM 爱好者协会',
    headline: '把遇到的题串起来',
    prose:
      '在算法竞赛部担任部长的这一年，五月写背包，七月整理最小生成树。现在，旧文里的问题也可以在浏览器里试一遍。',
    link: '动手装一次行囊',
    href: '/lab?experiment=pack',
  },
  {
    year: '2022',
    place: 'ICPC 亚洲区域赛 · 合肥',
    headline: '队伍的第一块铜牌',
    prose:
      '热身赛漏掉的枚举，正赛只测了一组样例的提交，还有封榜后才通过的那道题。最后，SZTU_AtDawn 解出四题，排在第 176 名。',
    link: '回到比赛当天',
    href: '#recap',
  },
  {
    year: '2023',
    place: '深圳技术大学',
    headline: '本科篇，收笔',
    prose:
      '四年的物联网工程本科学习在这一年结束。比赛、补题和长篇总结留在了文章库里，可以按年份回看。',
    link: '翻阅本科旧文',
    href: '/archive?chapter=undergraduate',
  },
  {
    year: '2025',
    place: '西北工业大学',
    headline: '开始读软件工程硕士',
    prose:
      '2025 年起，进入软件工程硕士阶段。研一期间获得华为杯中国研究生数学建模竞赛全国三等奖。',
    link: '看看现在的作品',
    href: '/projects',
  },
];
const scenes = [
  {
    label: '开局',
    title: '贪心，还是直接枚举？',
    context: '找到了签到题。队友想试贪心，数据范围看起来也容得下直接枚举。',
    choices: ['推导贪心的正确性', '先估算枚举次数，能过就写'],
    picked: 1,
    story:
      '前一天热身赛，最简单的枚举题因为想得太复杂而没写出来。正赛看过数据范围后，队里直接用了枚举，很快拿下了第一题。',
  },
  {
    label: '第一次提交',
    title: '样例一过了，现在交吗？',
    context: 'G 题的图论做法看起来没问题，第一组样例也对上了。',
    choices: ['立刻提交，先省下机时', '跑完剩余样例，再核对题意'],
    picked: 0,
    story:
      '队里只测了样例一就交了，结果答错。自己造数据查了很久，后来才发现样例二过不了。题目要最大值，代码求成了最小值。',
  },
  {
    label: '分配机时',
    title: '六页题面的模拟，值得开吗？',
    context: '队里有人擅长模拟。这题看起来花时间就能写完，可全队只有一台电脑。',
    choices: ['先让擅长模拟的队友上机', '先核对细节，给其他题留出机时'],
    picked: 0,
    story:
      '写了一个多小时、150 多行代码后，队里发现题目可能有陷阱，决定放弃。封榜后题面又改了两次，最终没有队伍通过。',
  },
  {
    label: '封榜前后',
    title: '继续调 B，还是一起看麻将？',
    context: 'B 题本地跑得没问题，提交却一直错。另一道麻将题可以尝试搜索打表。',
    choices: ['继续找 B 题失败的原因', '先帮忙把麻将题做出来'],
    picked: 1,
    story:
      '队里转去一起看麻将题，花了二十多分钟打表，封榜后顺利通过。最后大家又回头看 B，仍没通过。赛后怀疑是精度问题，复盘里没有下定论。',
  },
];
function Recap() {
  const [index, go] = useState(0),
    [pick, choose] = useState<number | null>(null);
  const current = scenes[index];
  function step(next: number) {
    choose(null);
    go(next);
  }
  return (
    <section className="journey-recap" id="recap" aria-labelledby="recap-title">
      <div>
        <span className="st-tone">2022.11　/　ICPC</span>
        <h2 id="recap-title">一台电脑，三个队友</h2>
        <p>四个从比赛总结里摘出的选择。先做决定，再看队伍当时怎么做。</p>
        <a href="/posts/icpc-2022-hefei" className="st-link">
          读完整复盘 <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="journey-choice">
        {current ? (
          <>
            <div className="st-row">
              <span className="st-tone">
                0{index + 1} / 04　{current.label}
              </span>
              <div className="journey-steps">
                {scenes.map((scene, i) => (
                  <span key={scene.label} data-lit={i <= index} />
                ))}
              </div>
            </div>
            <h3>{current.title}</h3>
            <p>{current.context}</p>
            <div className="journey-options">
              {current.choices.map((choice, i) => (
                <button
                  key={choice}
                  aria-pressed={pick === i}
                  onClick={() => choose(i)}
                >
                  <span>{i ? 'B' : 'A'}</span>
                  {choice}
                </button>
              ))}
            </div>
            {pick !== null && (
              <div className="journey-outcome" aria-live="polite">
                <strong>
                  现场选了 {current.picked ? 'B' : 'A'}　·　
                  {pick === current.picked ? '和你一样' : '和你的选择不同'}
                </strong>
                <p>{current.story}</p>
              </div>
            )}
            <div className="st-row">
              <button
                className="st-btn plain"
                disabled={!index}
                onClick={() => step(index - 1)}
              >
                <ChevronLeft size={16} />
                上一步
              </button>
              <button
                className="st-btn primary"
                disabled={pick === null}
                onClick={() => step(index + 1)}
              >
                {index === scenes.length - 1 ? '看最终成绩' : '下一个选择'}
                <ArrowRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <div className="journey-result" aria-live="polite">
            <span className="st-tone">SZTU_AtDawn</span>
            <h3>4 题通过，第 176 名，铜牌。</h3>
            <p>
              在合肥，队伍延续了封榜后过题的传统。最后一题带来的这块铜牌，是这支队伍的第一块。
            </p>
            <button className="st-btn" onClick={() => step(0)}>
              <RotateCcw size={16} />
              重新选择
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
function resolveYear(year?: string | null) {
  const find = years.findIndex((item) => item.year === year);
  return find < 0 ? 3 : find;
}
export function Journey({ initial }: { initial?: string }) {
  const [index, setIndex] = useState(resolveYear(initial));
  const year = years[index];
  useEffect(() => {
    const pop = () =>
      setIndex(resolveYear(new URL(location.href).searchParams.get('year')));
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);
  function select(next: number) {
    setIndex(next);
    const url = new URL(location.href);
    url.hash = '';
    url.searchParams.set('year', years[next].year);
    if (url.href !== location.href)
      history.replaceState(history.state, '', url);
  }
  return (
    <>
      <section className="journey-stage" aria-label="求学与竞赛经历">
        <Horizon index={index} />
        <div className="journey-story" key={index} aria-live="polite">
          <span>{year.place}</span>
          <h2>{year.headline}</h2>
          <p>{year.prose}</p>
          <a href={year.href}>
            {year.link}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </section>
      <div className="journey-strip">
        <button
          aria-label="上一年记录"
          className="st-btn plain square"
          onClick={() => select(index - 1)}
          disabled={!index}
        >
          <ChevronLeft size={18} />
        </button>
        <nav aria-label="选择年份">
          {years.map((row, i) => (
            <button
              key={row.year}
              onClick={() => select(i)}
              aria-current={i === index ? 'step' : undefined}
            >
              {row.year}
            </button>
          ))}
        </nav>
        <button
          aria-label="下一年记录"
          className="st-btn plain square"
          onClick={() => select(index + 1)}
          disabled={index === years.length - 1}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <Recap />
    </>
  );
}
