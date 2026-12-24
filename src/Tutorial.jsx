import { useEffect, useRef } from 'react';
import { ArrowDownToLine, ArrowRight, Check, GraduationCap, X } from 'lucide-react';
import { activeAnimation } from './studio';

const STEPS = [
  {
    title: 'Draw your sprite',
    instruction: 'Click or drag with the Pencil on frame 1. Try a plus sign with a center pixel and one on each side.',
    next: 'Next: Animate',
  },
  {
    title: 'Make it move',
    instruction: 'Open Frames and animations on the left. Use Motion Maker under Animations, or duplicate a frame and draw a change on the copy.',
    next: 'Next: Preview',
  },
  {
    title: 'Preview your loop',
    instruction: 'Choose your clip under Animations, then press Play in the Frames panel. Try changing FPS to adjust the speed.',
    next: 'Next: Export',
  },
  {
    title: 'Export a sprite sheet',
    instruction: 'Click Export, choose Sprite sheet, then Download. The PNG puts your frames side by side by default.',
    next: 'Finish tutorial',
  },
];

export function tutorialChecks(project, tutorial) {
  if (!tutorial) return [];
  const layers = project.layers.filter(layer => layer.visible);
  const allFrames = project.animations.flatMap(animation => animation.frames);
  const firstFrame = allFrames.find(frame => frame.id === tutorial.firstId) || activeAnimation(project).frames[0];

  if (tutorial.step === 0) {
    const pixels = Array.from({ length: project.w * project.h }, (_, index) =>
      layers.some(layer => firstFrame.pixels[layer.id][index]));
    const painted = pixels.filter(Boolean).length;
    return [['Paint at least 3 pixels (' + Math.min(3, painted) + '/3)', painted >= 3]];
  }

  if (tutorial.step === 1) {
    const copies = allFrames.filter(frame => tutorial.copies[frame.id]);
    const edited = copies.some(frame => {
      const baseline = tutorial.copies[frame.id];
      return layers.some(layer => frame.pixels[layer.id].some((pixel, index) =>
        pixel !== (baseline[layer.id]?.[index] ?? null)));
    });
    return [['Generate or duplicate a frame', copies.length > 0], ['Create a visible change between frames', edited]];
  }

  if (tutorial.step === 2) return [['Play the animation', tutorial.previewed]];
  if (tutorial.step === 3) return [['Download a PNG sprite sheet', tutorial.exported]];
  return [];
}

export function TutorialCoach({ step, checks, advance, previous, exit, restore, saveCopy }) {
  const heading = useRef(null);
  const completed = step === STEPS.length;
  const lesson = STEPS[step];

  useEffect(() => heading.current.focus({ preventScroll: true }), [step]);

  return <aside className="tutorial-coach" aria-labelledby="tutorial-heading">
    <div className="tutorial-kicker">
      <span><GraduationCap size={17} /> First sprite tutorial</span>
      <button type="button" className="icon-button" title="Exit tutorial" aria-label="Exit tutorial" onClick={exit}><X size={17} /></button>
    </div>
    <div className="tutorial-progress" role="progressbar" aria-label="Tutorial progress" aria-valuemin={0} aria-valuemax={STEPS.length}
      aria-valuenow={step} aria-valuetext={completed ? 'Complete' : 'Step ' + (step + 1) + ' of ' + STEPS.length}>
      {STEPS.map(({ title }, index) => <span key={title} data-state={index < step ? 'done' : index === step ? 'current' : 'upcoming'} />)}
    </div>
    <div className="tutorial-count">{completed ? 'TUTORIAL COMPLETE' : 'STEP ' + (step + 1) + ' OF ' + STEPS.length}</div>
    <h2 id="tutorial-heading" tabIndex={-1} ref={heading}>{completed ? 'Your first sprite is ready' : lesson.title}</h2>
    <p>{completed ? 'You drew a sprite, animated it, and downloaded a PNG. Save an editable copy to work on it again later.' : lesson.instruction}</p>
    {completed
      ? <div className="tutorial-actions">
        <button className="primary-button" onClick={saveCopy}><ArrowDownToLine size={15} /> Download editable copy</button>
        <button className="secondary-button" onClick={restore}>Return to original project</button>
      </div>
      : <>
        <ul className="tutorial-checks" aria-live="polite">
          {checks.map(([label, done]) => <li key={label} className={done ? 'done' : ''}>
            <span className="tutorial-check-icon" aria-hidden="true">{done && <Check size={12} />}</span>
            <span className="visually-hidden">{done ? 'Done: ' : 'To do: '}</span>{label}
          </li>)}
        </ul>
        <div className="tutorial-actions tutorial-navigation">
          {step > 0 && <button className="secondary-button" onClick={previous}>Back</button>}
          <button className="primary-button" disabled={checks.some(([, done]) => !done)} onClick={advance}>
            {lesson.next} <ArrowRight size={15} />
          </button>
        </div>
      </>}
  </aside>;
}
