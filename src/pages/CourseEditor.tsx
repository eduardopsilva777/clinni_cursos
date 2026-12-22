import { useState } from 'react';
import { actions, newId, useApp } from '../data/store';
import { to } from '../app/router';
import { CATEGORIES, CATEGORY_IDS } from '../domain/categories';
import { submitProblems, today } from '../domain/rules';
import type { CourseContent, Lesson, Module, Question } from '../domain/types';
import { parseVideo } from '../domain/video';
import { CourseCard, NotFound, toast } from '../ui/bits';
import { PieceImage } from '../ui/Piece';
import { courseStatus } from './ClinicPanel';

const at = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, k) => (k === i ? { ...x, ...patch } : x));
const without = <T,>(list: T[], i: number) => list.filter((_, k) => k !== i);
const swap = <T,>(list: T[], i: number, j: number) => { const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; return n; };

export function CourseEditor({ id }: { id: string }) {
  const s = useApp(), course = s.courses.find((c) => c.id === id);
  if (!course) return <NotFound what="Curso" />;
  const d = course.draft, clinic = s.clinics.find((k) => k.id === course.clinicId);
  const put = (p: Partial<CourseContent>) => actions.editDraft(id, { ...d, ...p });
  const mods = (m: Module[]) => put({ modules: m });
  const problems = submitProblems(s, course, today()), [label, tone] = courseStatus(course);
  const blankLesson = (): Lesson => ({ id: newId('a'), title: '', minutes: 10, free: false, points: [], checklist: [], videoUrl: '' });
  return (
    <div className="wrap page editor">
      <form onSubmit={(e) => e.preventDefault()}>
        <a href={to('painel-clinica')}>Voltar aos cursos</a>
        <h1>{d.title || 'Novo curso'}</h1>
        <section className="form">
          <label>Título<input id="titulo" value={d.title} onChange={(e) => put({ title: e.target.value })} /></label>
          <label>Descrição curta<input id="descricao" value={d.tagline} onChange={(e) => put({ tagline: e.target.value })} /></label>
          <fieldset><legend>Categoria</legend><div className="cat-pick">{CATEGORY_IDS.map((c) => (
            <label key={c} style={{ ['--field' as string]: CATEGORIES[c].field }}><input type="radio" name="cat" checked={d.category === c} onChange={() => put({ category: c })} /><PieceImage category={c} variant={d.variant} /><span>{CATEGORIES[c].name}</span></label>
          ))}</div></fieldset>
          <fieldset><legend>Acabamento da peça</legend><div className="row">{[0, 1].map((v) => <label key={v} className="radio"><input type="radio" name="var" checked={d.variant === v} onChange={() => put({ variant: v })} />{v ? 'Segunda cor' : 'Primeira cor'}</label>)}</div></fieldset>
          <div className="three">
            <label>Nível<select id="nivel-curso" value={d.level} onChange={(e) => put({ level: e.target.value as CourseContent['level'] })}><option>Iniciante</option><option>Intermediário</option><option>Avançado</option></select></label>
            <label>Preço em reais<input id="preco" type="number" min={0} step="0.01" defaultValue={d.priceCents / 100} onChange={(e) => put({ priceCents: Math.round(e.target.valueAsNumber * 100) })} /></label>
            <label>Quem ensina<input id="instrucao" value={d.instructor} onChange={(e) => put({ instructor: e.target.value })} /></label>
          </div>
          <label>O que o aluno vai conseguir fazer<textarea id="resultados" rows={3} value={d.outcomes.join('\n')} onChange={(e) => put({ outcomes: e.target.value.split('\n') })} /><small>Um resultado por linha.</small></label>
        </section>
        <h2>Módulos</h2>
        {d.modules.map((m, i) => (
          <section key={m.id} className="mod" aria-label={`Módulo ${i + 1}`}>
            <div className="mod-head">
              <label className="grow">Módulo {i + 1}<input id={`mod-${m.id}`} value={m.title} onChange={(e) => mods(at(d.modules, i, { title: e.target.value }))} placeholder="Título do módulo" /></label>
              <Tools i={i} n={d.modules.length} what="módulo" move={(j) => mods(swap(d.modules, i, j))} remove={() => mods(without(d.modules, i))} />
            </div>
            {m.lessons.map((l, k) => <LessonForm key={l.id} l={l} i={k} n={m.lessons.length} put={(p) => mods(at(d.modules, i, { lessons: at(m.lessons, k, p) }))}
              move={(j) => mods(at(d.modules, i, { lessons: swap(m.lessons, k, j) }))} remove={() => mods(at(d.modules, i, { lessons: without(m.lessons, k) }))} />)}
            <div className="row">
              <button type="button" className="btn btn-line btn-small" onClick={() => mods(at(d.modules, i, { lessons: [...m.lessons, blankLesson()] }))}>Adicionar aula</button>
              <button type="button" className="btn btn-line btn-small" onClick={() => mods(at(d.modules, i, { quiz: [...m.quiz, { id: newId('q'), text: '', options: ['', '', ''], answer: 0 }] }))}>Adicionar pergunta ao quiz</button>
            </div>
            {m.quiz.map((q, k) => <QuestionForm key={q.id} q={q} i={k} put={(p) => mods(at(d.modules, i, { quiz: at(m.quiz, k, p) }))} remove={() => mods(at(d.modules, i, { quiz: without(m.quiz, k) }))} />)}
          </section>
        ))}
        <button type="button" className="btn btn-line" onClick={() => mods([...d.modules, { id: newId('m'), title: '', lessons: [blankLesson()], quiz: [] }])}>Adicionar módulo</button>
      </form>
      <aside className="editor-side">
        <span className={'status ' + tone}>{label}</span>
        <CourseCard id={id} c={d} clinic={clinic} rating={{ avg: 0, n: 0 }} />
        {course.review === 'recusado' && <p className="alert bad">Motivo da recusa: {course.reviewNote || 'não informado'}</p>}
        {course.review === 'em_analise' ? <p className="alert">O curso está na fila de análise. Se você editar, ele sai da fila e precisa ser enviado de novo.</p>
          : course.review === 'aprovado' ? <p>A versão no ar é igual a esta. Edite para preparar uma nova.</p>
            : <>
              {problems.length > 0 && <div><strong>Falta para enviar</strong><ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul></div>}
              <button className="btn" disabled={problems.length > 0} onClick={() => { actions.submitCourse(id); toast('Curso enviado para análise'); }}>Enviar para análise</button>
            </>}
        <small>As alterações são salvas automaticamente.{course.live && ' Os alunos continuam vendo a versão aprovada.'}</small>
      </aside>
    </div>
  );
}

function Tools({ i, n, what, move, remove }: { i: number; n: number; what: string; move: (j: number) => void; remove: () => void }) {
  const icon = (d: string) => <svg className="check" viewBox="0 0 20 20" aria-hidden="true"><path d={d} /></svg>;
  return (
    <span className="tools">
      <button type="button" disabled={i === 0} onClick={() => move(i - 1)} aria-label={`Subir ${what} ${i + 1}`}>{icon('m4 12 6-6 6 6')}</button>
      <button type="button" disabled={i === n - 1} onClick={() => move(i + 1)} aria-label={`Descer ${what} ${i + 1}`}>{icon('m4 8 6 6 6-6')}</button>
      <button type="button" onClick={remove} aria-label={`Excluir ${what} ${i + 1}`}>{icon('m5 5 10 10M15 5 5 15')}</button>
    </span>
  );
}

function LessonForm({ l, i, n, put, move, remove }: { l: Lesson; i: number; n: number; put: (p: Partial<Lesson>) => void; move: (j: number) => void; remove: () => void }) {
  const [open, setOpen] = useState(!l.title);
  const badUrl = l.videoUrl.trim() !== '' && !parseVideo(l.videoUrl);
  return (
    <details className="les" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><span className="grow">Aula {i + 1}: {l.title || 'sem título'}</span>{l.free && <em>Grátis</em>}</summary>
      <div className="form">
        <div className="mod-head"><label className="grow">Título da aula<input id={`les-${l.id}`} value={l.title} onChange={(e) => put({ title: e.target.value })} /></label><Tools i={i} n={n} what="aula" move={move} remove={remove} /></div>
        <div className="two">
          <label>Duração em minutos<input type="number" min={1} max={600} defaultValue={l.minutes} onChange={(e) => put({ minutes: Math.max(1, Math.round(e.target.valueAsNumber) || 1) })} /></label>
          <label className="radio"><input type="checkbox" checked={l.free} onChange={(e) => put({ free: e.target.checked })} />Aula grátis, aberta a todos</label>
        </div>
        <label>Link do vídeo<input type="url" value={l.videoUrl} aria-invalid={badUrl} onChange={(e) => put({ videoUrl: e.target.value })} placeholder="https://youtu.be/..." />
          <small className={badUrl ? 'bad-text' : ''}>{badUrl ? 'Este link não funciona aqui. Use YouTube, Vimeo ou um arquivo .mp4 ou .webm em https.' : 'YouTube, Vimeo ou arquivo .mp4. Sem link, a aula mostra um vídeo de demonstração.'}</small></label>
        <div className="two">
          <label>Tópicos da aula<textarea rows={4} value={l.points.join('\n')} onChange={(e) => put({ points: e.target.value.split('\n') })} /><small>Um por linha.</small></label>
          <label>Lista de conferência<textarea rows={4} value={l.checklist.join('\n')} onChange={(e) => put({ checklist: e.target.value.split('\n') })} /><small>Um item por linha, opcional.</small></label>
        </div>
      </div>
    </details>
  );
}

function QuestionForm({ q, i, put, remove }: { q: Question; i: number; put: (p: Partial<Question>) => void; remove: () => void }) {
  return (
    <fieldset className="les form"><legend>Pergunta {i + 1} do quiz</legend>
      <label>Pergunta<input id={`q-${q.id}`} value={q.text} onChange={(e) => put({ text: e.target.value })} /></label>
      {q.options.map((o, k) => (
        <div key={k} className="answer">
          <input type="radio" name={q.id} checked={q.answer === k} onChange={() => put({ answer: k })} aria-label={`Alternativa ${k + 1} é a correta`} />
          <input value={o} onChange={(e) => put({ options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} aria-label={`Alternativa ${k + 1}`} placeholder={`Alternativa ${k + 1}`} />
        </div>
      ))}
      <small>Marque o círculo da resposta correta.</small>
      <button type="button" className="link" onClick={remove}>Excluir pergunta {i + 1}</button>
    </fieldset>
  );
}
