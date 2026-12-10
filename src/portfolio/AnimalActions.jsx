import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {HugeiconsIcon} from '@hugeicons/react';
import {
  ArrowLeft01Icon, FocusPointIcon, Leaf02Icon, Moon02Icon,
  PlayIcon, RotateLeft01Icon, WalkingIcon
} from '@hugeicons/core-free-icons';
import {WarmTooltipGroup, WarmTooltipPopover} from '../components/WarmTooltip';
import './animal-actions.css';

const names = {orange: '没耳朵猫', tabby: '巴日', horse: '大胖橘 · 小马', frog: '树蛙'};
const cats = ['tabby', 'orange'];
const catIcon = paths => paths.map((d, key) => ['path', {d, key, stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round'}]);
const StandingCatIcon = catIcon([
  'M5.5 12C3 12 1.8 10.4 2.1 8.1c.2-1.2 1.2-2 2.3-2',
  'M6.1 20v-4.2c-.6-.6-.9-1.4-.9-2.2 0-1.7 1.4-3.1 3.2-3.1h6.2V5.2l2.3 1.9h2l2.4-1.9v4.1l.8 1.7c0 1.1-.9 2-2 2h-2.6l-1 3.4V20',
  'M9 20v-3h4.5v3M18.8 10h.1'
]);
const GroomingCatIcon = catIcon([
  'M4.4 17.3V9.1L3.7 4l4.6 2.7c1.5-.4 3-.4 4.6 0l4-2.7-.2 5.5c.3.7.4 1.3.4 2',
  'M4.4 17.3c.9 1.6 2 2.8 4 2.8h5.4M7.2 12.2l1.4 1 1.4-1M11.7 15l.9.6.9-.6',
  'M14.2 20.7l-.6-4.6a2.9 2.9 0 0 1 2.1-3.3l2.1-.6a2.4 2.4 0 0 1 3 2.5l-.1 1.1a2.5 2.5 0 0 1-2.5 2.4h-1.3v2.5M16.6 13l.3 1.7m2-2.1.3 1.7'
]);
const catActions = [
  {value: 'auto', label: '自由活动', icon: StandingCatIcon},
  {value: 'sleep', label: '睡觉', icon: Moon02Icon},
  {value: 'groom', label: '舔毛', icon: GroomingCatIcon}
];
const horseActions = [
  {value: 'roll', label: '躺下翻滚', icon: RotateLeft01Icon},
  {value: 'walk', label: '散步', icon: WalkingIcon},
  {value: 'graze', label: '低头吃草', icon: Leaf02Icon}
];

function FlyIcon() {
  return <span className="animal-fly" aria-hidden="true"><i /><b /></span>;
}

function AnimalToolbar({id, focus, host, returnToFrog}) {
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh(v => v + 1);
    const events = ['undes:pets-state', 'undes:doorstep-horse-state', 'undes:frog-state'];
    events.forEach(event => window.addEventListener(event, update));
    return () => events.forEach(event => window.removeEventListener(event, update));
  }, []);
  useEffect(() => {
    if (focus) host.current?.querySelector('button[aria-pressed=true], button:enabled')?.focus({preventScroll: true});
  }, [focus, host]);

  const interior = window.UNDES_INTERIOR;
  const horse = window.UNDES_DOORSTEP_HORSE;
  const pet = interior?.state.pets.find(p => p.id === id);
  const mode = id === 'horse' ? horse?.state.mode : pet?.auto ? 'auto' : pet?.mode;
  const closeup = interior?.state.camera?.view === 'terrarium';
  const frog = interior?.state.frog;
  const options = id === 'horse' ? horseActions : catActions;
  const resumeHorse = id === 'horse' && window.UNDES_3D?.state.paused &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;

  const action = (label, Icon, click, pressed, disabled = false) => (
    <button key={label} type="button" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={click}>
      {Icon ? <HugeiconsIcon icon={Icon} size={21} strokeWidth={1.7} aria-hidden="true" /> : <FlyIcon />}
    </button>
  );

  return <div id="animalActions" ref={host} className="animal-actions" role="group" aria-label={names[id] + '互动'} data-animal={id}>
    {id === 'frog' ? <>
      {closeup
        ? action('返回工作室', ArrowLeft01Icon, () => {
          interior.leaveTerrarium();
          returnToFrog();
        })
        : action('近看树蛙', FocusPointIcon, () => {
          if (interior.enterTerrarium()) returnToFrog(true);
        })}
      {action('喂一只苍蝇', null, () => interior.feedFrog(), undefined, !closeup || !frog?.canFeed)}
      <span className="sr-only" role="status">{frog?.mode === 'feeding' ? '正在捕食' : frog?.mode === 'satisfied' ? '吃到了' : ''}</span>
    </> : <>
      {options.map(({value, label, icon}) => action(label, icon, () => {
        if (id === 'horse') horse.command(value);
        else interior.command(id, value);
      }, mode === value))}
      {resumeHorse && action('继续活动', PlayIcon, () => {
        document.getElementById('pauseExterior').click();
        refresh(v => v + 1);
      })}
    </>}
  </div>;
}

function AnimalActions() {
  const [view, setView] = useState(null);
  const host = useRef(null);
  const live = useRef(null);
  const leaveTimer = useRef();
  const over = useRef(false);

  const cancelLeave = () => {
    clearTimeout(leaveTimer.current);
    leaveTimer.current = undefined;
  };
  const hide = (focus = false) => {
    cancelLeave();
    over.current = false;
    const item = live.current;
    live.current = null;
    setView(v => v?.open ? {...v, open: false} : v);
    if (focus && item) {
      document.getElementById(item.id === 'horse' ? 'exteriorCanvas' : 'interiorCanvas')?.focus({preventScroll: true});
    }
  };
  const leave = id => {
    if (live.current?.id !== id || live.current.pinned || over.current ||
        host.current?.contains(document.activeElement) || leaveTimer.current !== undefined) return;
    leaveTimer.current = setTimeout(() => {
      leaveTimer.current = undefined;
      if (!over.current && !host.current?.contains(document.activeElement)) hide();
    }, 360);
  };
  const show = (id, options = {}) => {
    if (!names[id] || document.querySelector('dialog[open]')) return;
    if (live.current?.pinned && !options.pinned) return;
    cancelLeave();
    if (live.current?.id === id && (!options.pinned || live.current.pinned) && !options.reposition) return;
    const point = id === 'horse' ? window.UNDES_DOORSTEP_HORSE?.screenPoint() : null;
    const x = options.x ?? point?.x ?? innerWidth / 2;
    const y = options.y ?? point?.y ?? innerHeight * .5;
    const anchor = {x, y: Math.max(75, Math.min(innerHeight - 75, y))};
    const next = {id, pinned: !!options.pinned, anchor, open: true};
    live.current = next;
    setView(next);
  };

  useEffect(() => {
    window.UNDES_ANIMALS = {show, hide, leave, get state() {return live.current;}};
    const outside = e => {
      if (!host.current?.contains(e.target)) hide();
    };
    const escape = e => {
      if (e.key !== 'Escape' || !live.current) return;
      if (live.current.id === 'frog' && window.UNDES_INTERIOR?.state.camera?.view === 'terrarium') {
        window.UNDES_INTERIOR.leaveTerrarium();
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      hide(true);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape, true);
    const observer = new MutationObserver(() => {
      if (document.querySelector('dialog[open]')) hide();
    });
    document.querySelectorAll('dialog').forEach(dialog => observer.observe(dialog, {attributes: true, attributeFilter: ['open']}));
    return () => {
      delete window.UNDES_ANIMALS;
      cancelLeave();
      observer.disconnect();
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape, true);
    };
  }, []);

  useEffect(() => {
    document.getElementById('horseAccess')?.setAttribute('aria-expanded', String(view?.open && view.id === 'horse'));
  }, [view]);

  const openDiary = id => window.dispatchEvent(new CustomEvent('undes:select-pet', {detail: id}));
  return <>
    <nav className="animal-keyboard-access" aria-label="动物互动快捷入口">
      {cats.map(id => <button key={id + '-diary'} onClick={() => openDiary(id)}>{names[id]}的日记</button>)}
      {[...cats, 'frog'].map(id => <button key={id} onClick={() => show(id, {pinned: true})}>{names[id]}互动</button>)}
    </nav>
    <WarmTooltipGroup delay={400} warmWindow={550} travel={300} lean={2}>
      {view && <WarmTooltipPopover open={view.open} target={view.anchor} instant={view.pinned}
        side={view.anchor.y > innerHeight / 2 ? 'top' : 'bottom'}
        content={<AnimalToolbar key={view.id + ':' + view.pinned} id={view.id} focus={view.pinned} host={host}
          returnToFrog={closeup => show('frog', {pinned: true, reposition: true, y: closeup ? innerHeight - 82 : undefined})} />}
        onPointerEnter={() => {over.current = true; cancelLeave();}}
        onPointerLeave={() => {over.current = false; leave(view.id);}}
        onBlur={e => {if (!e.currentTarget.contains(e.relatedTarget)) leave(view.id);}}
      />}
    </WarmTooltipGroup>
  </>;
}

const mount = document.getElementById('animalActionsRoot');
if (mount) createRoot(mount).render(<AnimalActions />);
