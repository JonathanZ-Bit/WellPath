import { loadWellPath, saveWellPath } from './storage.js';

const state = loadWellPath();
const $ = (id) => document.getElementById(id);
const isToday = (value, now = new Date()) => {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
};
const todayMinutes = () => state.exercises.filter((item) => isToday(item.createdAt)).reduce((sum, item) => sum + Number(item.minutes || 0), 0);

function refreshStats() {
  $('activeMinutes').textContent = todayMinutes();
  $('mealCount').textContent = state.meals.length;
}

async function ask(message) {
  const response = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error?.message || 'The AI could not answer.');
    error.fix = data.error?.fix;
    throw error;
  }
  return data.answer;
}

$('mealForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = $('mealInput');
  const button = event.submitter;
  const meal = input.value.trim();
  button.disabled = true; button.textContent = 'Thinking…';
  $('mealFeedback').hidden = false; $('mealFeedback').textContent = 'Thinking about your win…';
  try {
    const answer = await ask(`The student logged this meal: “${meal}”. Give a few sentences of encouraging, student-friendly feedback. Use these two clear labels: “Add more of:” with one or two helpful food groups or simple ideas, and “You do not need to add right now:” with one reassuring note about what is already okay or not necessary to chase from one meal. Explain that health comes from a balanced pattern over time, not from making one meal perfect. This is a gentle next step, not a diagnosis or a strict rule. Ask gently if they are feeling okay. Never shame food, prescribe calories, or make medical claims.`);
    $('mealFeedback').textContent = answer;
    state.meals.push({ id: crypto.randomUUID(), name: meal, createdAt: new Date().toISOString() }); saveWellPath(state); refreshStats(); input.value = '';
  } catch (error) { $('mealFeedback').textContent = error.message; }
  button.disabled = false; button.textContent = 'Get feedback';
});

 $('exerciseForm').addEventListener('submit', async (event) => {
  event.preventDefault(); const name = $('exerciseInput').value.trim(); const minutes = Number($('minutesInput').value); const button = event.submitter;
  if (!name || !minutes) return;
  button.disabled = true; button.textContent = 'Thinking…';
  const feedback = $('exerciseFeedback');
  feedback.hidden = false; feedback.textContent = 'Thinking of a few movement options…';
  state.exercises.push({ id: crypto.randomUUID(), name, minutes, createdAt: new Date().toISOString() }); saveWellPath(state); refreshStats(); $('exerciseNotice').hidden = false; $('exerciseNotice').textContent = `${minutes} active minutes added — nice work choosing movement that works for you.`; event.target.reset();
  try {
    feedback.textContent = await ask(`The student logged ${minutes} minutes of ${name}. Give a few short, encouraging, student-friendly suggestions for optional gentle movements that include different body areas, such as legs, core, upper body, balance, or flexibility. Explain these are choices for variety, not exercises the student needs because something is wrong. Emphasize that staying healthy means balancing movement with rest and stopping before the body is overexhausted. Do not diagnose, prescribe calories, shame the student, or make medical claims. Remind them to rest and tell a trusted adult if they feel faint, very weak, have trouble breathing, or feel seriously unwell.`);
  } catch (error) { feedback.textContent = `Your movement was saved. I could not get suggestions right now: ${error.message}`; }
  button.disabled = false; button.textContent = 'Log it';
});

$('planButton').addEventListener('click', async (event) => {
  const button = event.currentTarget; button.disabled = true; button.textContent = 'Thinking…'; $('planOutput').innerHTML = '<div class="plan-placeholder">Making a flexible plan for your week…</div>';
  try {
    const answer = await ask('Make a simple, student-friendly 7-day plan with one encouraging meal idea and one gentle movement idea for each day. Make the plan meaningful and balanced: include lighter days or rest, vary movement, and make sure it supports health without overexhausting the body. Keep it flexible, do not prescribe calories, and include a reminder to rest and ask a trusted adult for help if someone feels faint or very weak. Format each day as: Day: Meal — Movement.');
    $('planOutput').innerHTML = `<div class="answer plan-answer">${answer.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}</div>`;
  } catch (error) { $('planOutput').innerHTML = `<div class="plan-placeholder">${error.message}</div>`; }
  button.disabled = false; button.textContent = 'Make my plan';
});

$('askForm').addEventListener('submit', async (event) => {
  event.preventDefault(); const input = $('askInput'); const button = $('askButton'); const status = $('askStatus'); const output = $('askOutput');
  button.disabled = true; button.textContent = 'Thinking…'; status.textContent = 'WellPath is thinking…'; output.hidden = true;
  try { output.textContent = await ask(input.value.trim()); output.hidden = false; status.textContent = ''; } catch (error) { status.textContent = error.message; }
  button.disabled = false; button.textContent = 'Ask WellPath AI';
});

$('faintButton').addEventListener('click', () => {
  const steps = $('faintSteps');
  steps.hidden = false;
  requestAnimationFrame(() => {
    steps.scrollIntoView({ behavior: 'smooth', block: 'center' });
    steps.querySelector('h3').focus({ preventScroll: true });
  });
});

refreshStats();
