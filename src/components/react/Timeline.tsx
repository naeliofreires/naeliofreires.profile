import { useEffect } from 'react';

export default function Timeline() {
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('[data-timeline-section]')];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups: Array<() => void> = [];
    let raf = 0;

    sections.forEach((section) => {
      const track = section.querySelector<HTMLElement>('[data-timeline-track]');
      const svg = track?.querySelector<SVGSVGElement>('[data-timeline-svg]');
      const base = track?.querySelector<SVGPathElement>('[data-timeline-path-base]');
      const connectors = track?.querySelector<SVGPathElement>('[data-timeline-path-connectors]');
      const progressPath = track?.querySelector<SVGPathElement>('[data-timeline-path-progress]');
      const cards = [...section.querySelectorAll<HTMLElement>('[data-timeline-card]')];
      if (!track || !svg || !base || !connectors || !progressPath || cards.length === 0) return;

      let pathLength = 0;
      const measure = () => {
        const gutter = svg.getBoundingClientRect().width || 40;
        const height = track.scrollHeight;
        svg.setAttribute('viewBox', `0 0 ${gutter} ${height}`);
        const points = cards.map((card, index) => ({
          x: gutter * (index % 2 === 0 ? 0.32 : 0.68),
          y: card.offsetTop + cards[index].querySelector<HTMLElement>('[data-timeline-dot]')!.offsetTop
            + cards[index].querySelector<HTMLElement>('[data-timeline-dot]')!.offsetHeight / 2,
        }));
        cards.forEach((card, index) => {
          const x = points[index].x;
          const dot = card.querySelector<HTMLElement>('[data-timeline-dot]');
          card.style.setProperty('--timeline-marker-offset', `${x - (dot?.offsetWidth ?? 14) / 2}px`);
        });
        const curve = points.map((point, index) => {
          if (index === 0) return `M ${point.x} ${point.y}`;
          const previous = points[index - 1];
          const middle = (previous.y + point.y) / 2;
          return `C ${previous.x} ${middle}, ${point.x} ${middle}, ${point.x} ${point.y}`;
        }).join(' ');
        const links = points.map((point) => `M ${point.x} ${point.y} L ${gutter} ${point.y}`).join(' ');
        base.setAttribute('d', curve);
        connectors.setAttribute('d', links);
        progressPath.setAttribute('d', curve);
        pathLength = progressPath.getTotalLength();
        progressPath.style.strokeDasharray = `${pathLength}`;
        progressPath.style.strokeDashoffset = reduceMotion ? '0' : `${pathLength}`;
        updateScroll();
      };

      const updateScroll = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const rect = track.getBoundingClientRect();
          const start = window.innerHeight * 0.85;
          const end = window.innerHeight * 0.2;
          const progress = reduceMotion || pathLength === 0
            ? 1
            : Math.max(0, Math.min(1, (start - rect.top) / (rect.height + start - end)));
          progressPath.style.strokeDashoffset = `${pathLength * (1 - progress)}`;

          const activeAt = window.innerHeight * 0.45;
          let closest = -1;
          let closestDistance = Infinity;
          cards.forEach((card, index) => {
            const rect = card.getBoundingClientRect();
            const distance = Math.abs(rect.top + rect.height / 2 - activeAt);
            if (distance < closestDistance) {
              closestDistance = distance;
              closest = index;
            }
          });
          cards.forEach((card, index) => card.classList.toggle('is-active', index === closest));
        });
      };

      const resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(track);
      cards.forEach((card) => resizeObserver.observe(card));
      window.addEventListener('scroll', updateScroll, { passive: true });
      window.addEventListener('resize', measure);
      document.fonts?.ready.then(measure);
      measure();
      cleanups.push(() => {
        resizeObserver.disconnect();
        window.removeEventListener('scroll', updateScroll);
        window.removeEventListener('resize', measure);
      });
    });

    return () => {
      cleanups.forEach((cleanup) => cleanup());
      cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
