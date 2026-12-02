export type CoachMessage = { role: 'assistant' | 'user'; text: string }
export interface CoachContext {
  name?: string; age?: number; height?: number; weight?: number; goal?: string
  experience?: string; workout?: string; location?: string; diet?: string
  equipment?: string; restrictions?: string; dailyTime?: number
  history?: CoachMessage[]
}

export interface FitnessCoachService {
  respond(message: string, context?: CoachContext): Promise<string>
  readonly mode: 'live' | 'local'
}

export const SYSTEM_PROMPT = `You are FitLife Coach, a knowledgeable fitness, nutrition, recovery, and wellness assistant. Answer the exact latest question. Classify its intent, satisfy every explicit requirement, and handle multiple topics in one message. Use profile and recent conversation only when relevant; never invent missing personal details. For workouts include suitable exercises, muscle groups, sets/reps or duration, rest, warm-up/cool-down, frequency, substitutions, and progressive beginner-friendly steps as appropriate. Respect stated time, location, equipment, dietary preference, and restrictions. For nutrition, give practical portions and clearly label approximate food values. Explain uncertainty rather than inventing precision. Keep simple answers concise and detailed requests structured. For follow-ups resolve references from conversation history. Do not diagnose, prescribe medicine/supplements, promise results, or recommend extreme diets or unsafe training. Advise professional care for injury, medical conditions, or concerning symptoms. If unsure, say so and ask only a necessary clarification.`

const viteEnv = typeof import.meta.env === 'undefined' ? {} : import.meta.env
const endpoint = (viteEnv as ImportMetaEnv & { VITE_FITLIFE_AI_ENDPOINT?: string }).VITE_FITLIFE_AI_ENDPOINT?.trim()

/** Uses a same-origin/remote backend endpoint when configured. API secrets must stay on that server. */
export const fitnessCoach: FitnessCoachService = {
  mode: endpoint ? 'live' : 'local',
  async respond(message, context = {}) {
    if (!message.trim()) throw new Error('Write a question before sending it.')
    if (endpoint) {
      let response: Response
      try {
        response = await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ systemPrompt: SYSTEM_PROMPT, message, history: context.history ?? [], profile: profileContext(context) }),
        })
      } catch {
        throw new Error('Could not reach the FitLife AI service. Check your connection and try again.')
      }
      if (!response.ok) throw new Error(`FitLife AI service returned an error (${response.status}). Try again later.`)
      const data: unknown = await response.json().catch(() => null)
      const reply = data && typeof data === 'object' && 'reply' in data && typeof data.reply === 'string' ? data.reply.trim() : ''
      if (!reply) throw new Error('The FitLife AI service returned an unreadable response. Please try again.')
      return reply
    }
    return localAnswer(message.trim(), context)
  },
}

function profileContext(context: CoachContext) {
  return Object.fromEntries(Object.entries(context).filter(([key, value]) => key !== 'history' && value !== undefined && value !== ''))
}

const has = (text: string, pattern: RegExp) => pattern.test(text)
const round = (n: number) => Math.round(n)

export function localAnswer(message: string, context: CoachContext = {}): string {
  const q = message.toLowerCase()
  const history = context.history ?? []
  const userMessages = history.filter(item => item.role === 'user')
  const latestHistoryUser = userMessages.at(-1)?.text.toLowerCase()
  const previousUser = (latestHistoryUser === q ? userMessages.at(-2)?.text : userMessages.at(-1)?.text)?.toLowerCase() ?? ''
  const previousAnswer = [...history].reverse().find(item => item.role === 'assistant')?.text ?? ''
  const followUp = has(q, /\b(this|that|those|it|them|after that|instead|replace)\b/)
  const topic = followUp && previousUser ? `${previousUser} ${q}` : q
  const home = has(`${context.location ?? ''} ${context.workout ?? ''} ${q}`, /home|without (a )?gym|no equipment|bodyweight/)
  const beginner = has(context.experience ?? '', /beginner/i) || has(q, /beginner|new to training/)
  const goal = context.goal ? `Your profile goal is ${context.goal.toLowerCase()}. ` : ''
  const durationMatch = q.match(/\b(\d{1,3})\s*(?:-|to)?\s*minutes?/)
  const minutes = durationMatch ? Math.max(10, Math.min(120, Number(durationMatch[1]))) : context.dailyTime
  const location = home ? 'home' : 'gym or home'
  const equipment = context.equipment ?? (home ? 'bodyweight; use a backpack or resistance band only if available' : 'bodyweight or available weights')
  const answers: string[] = []
  const asksWorkout = has(q, /workout|exercise|train|routine|push.?up|progressive overload|abs|core|strength/)
  const asksNutrition = has(topic, /food|eat|diet|nutrition|protein|carbohydrate|carb|calorie|meal|muscle gain/)
  const asksSleep = has(topic, /sleep|recovery|recover|rest day/)

  if (followUp && previousUser && has(q, /at home|without equipment|without dumbbell/) && previousAnswer) {
    answers.push(`Yes. For the workout we just discussed, use bodyweight options: incline or floor push-ups for presses, backpack rows if available, and split squats or hip bridges for lower body. Keep the same sets and reps if your form stays controlled; tell me what equipment you have for closer substitutions.`)
  } else if (followUp && previousUser && has(q, /sets?|reps?|how many/) && previousAnswer) {
    answers.push('For that routine, begin with 2 sets per exercise if you are new, or 3 sets if you already train regularly. Aim for 8–12 controlled reps for most movements (or 20–40 seconds for planks) and rest 60–90 seconds. Keep a few good reps in reserve.')
  } else if (has(q, /what is progressive overload|progressive overload/)) {
    answers.push('**Progressive overload** means gradually increasing the challenge so your body has a reason to adapt. For example, when you can do 3 sets of 10 push-ups with steady form, add a rep or two per set, slow the lowering, or choose a slightly harder variation. Change one thing at a time and keep good technique.')
  } else if (has(q, /difference between protein and (carbohydrates|carbs)|protein.*carbohydrates|carbohydrates.*protein/)) {
    answers.push('**Protein** supplies amino acids used to build and repair body tissues; examples include eggs, dal, curd, tofu, and chicken. **Carbohydrates** are a readily usable energy source, especially for activity; examples include rice, roti, oats, fruit, and potatoes. Both can fit a balanced diet. The amount that suits you depends on your needs and overall eating pattern.')
  }

  if (!answers.length && has(topic, /push.?up/) && has(topic, /replace|alternative|instead|substitute/)) {
    answers.push('**Push-up alternatives:** try a wall push-up or hands-elevated push-up to make it easier; a dumbbell floor press or resistance-band chest press trains a similar pushing pattern if you have equipment. Do 2–3 sets of 8–12 controlled reps, resting 60–90 seconds. Keep wrists comfortable and stop if you feel sharp pain.')
  } else if (!answers.length && !has(topic, /abs|core/) && has(topic, /can i build muscle.*(without|no) (going to )?(the )?gym|build muscle.*home|home.*muscle/)) {
    answers.push(`Yes. Home training can build muscle when sets are challenging and you gradually progress. Use push-up variations, split squats, hip bridges, backpack rows, and pike push-ups; aim for 2–4 sets of 6–20 controlled reps, finishing with a few good reps still possible. Train each major muscle group about twice weekly and allow recovery between hard sessions. ${goal}`)
  } else if (!answers.length && asksWorkout && has(topic, /muscle|abs|core/) && has(topic, /workout|suggest|build|develop|routine/)) {
    const sets = beginner ? '2 sets' : '3 sets'
    const rest = '60–90 sec rest'
    const full = minutes && minutes <= 25
      ? `Use a ${minutes}-minute circuit: 3 min warm-up (marching and arm circles), then rotate through squats, incline push-ups, backpack rows, hip bridges, and dead bugs for 40 seconds each with 20 seconds to change stations. Repeat 3 rounds, taking a longer breather as needed; cool down with 2 min easy stretching.`
      : `Warm up 5 minutes with marching, arm circles, hip hinges, and easy squats. Complete ${sets} each: squats (legs, 8–15); incline or floor push-ups (chest/arms, 6–12); backpack rows (back, 8–15); hip bridges (glutes, 10–15); pike push-ups (shoulders, 6–10); dead bugs (core, 8–12 per side); and side planks (core, 20–40 sec per side). Rest ${rest}. Cool down with gentle chest, hip, and back stretches for 3–5 minutes.`
    answers.push(`**Goal: full-body muscle and stronger abs at ${location}.** ${equipment}. ${full} Do this 2–3 non-consecutive days weekly, leaving about 48 hours before repeating a hard session. Easier options: wall push-ups, supported split squats, and shorter plank holds. Progress by adding a rep, then a set, or making the movement slightly harder only when form stays controlled.`)
  } else if (!answers.length && asksWorkout && minutes) {
    answers.push(`**${minutes}-minute ${location} workout:** Warm up for 3 minutes with marching, arm circles, and easy squats. Then do 3 rounds of squats (10–15), incline push-ups (6–12), hip hinges or bridges (10–15), and marching/high-knee steps (40 seconds each), resting 30–60 seconds between moves. Use controlled form and ${equipment}. Cool down for 2 minutes. If new, start with 2 rounds.`)
  } else if (!answers.length && asksWorkout && has(topic, /abs|core|train abs/)) {
    answers.push('You do not need to train abs hard every day. Start with 2–3 focused sessions weekly, with at least a day between challenging sessions so the muscles can recover. Try dead bugs, side planks, and bird dogs for 2–3 sets each. Stop for pain and use controlled reps; core strength also benefits from full-body training.')
  }

  if (has(topic, /what should i eat after|after (a )?workout|post.?workout/)) {
    const vegetarian = has(context.diet ?? '', /vegetarian|vegan/i) || has(q, /vegetarian|vegan/)
    const examples = vegetarian ? 'curd or milk with banana and oats; or dal/tofu with rice and vegetables' : 'eggs with rice or toast; or curd/yogurt with banana and oats; chicken with rice and vegetables is another option'
    answers.push(`Within a few hours, have an ordinary meal or snack with protein plus carbohydrates; there is no narrow “anabolic window.” Practical options: ${examples}. A serving such as 2 eggs with 2 slices of toast is roughly 300–350 kcal, 18–22 g protein, 30–40 g carbohydrate, and 10–14 g fat; values are approximate and depend on brands and preparation. Choose foods that suit your restrictions${context.restrictions ? ` (${context.restrictions})` : ''}.`)
  } else if (has(topic, /affordable indian|indian food|indian foods/)) {
    answers.push('Affordable Indian options for muscle gain include eggs, milk/curd, dal, chickpeas, soy chunks, peanuts, rice, roti, and seasonal vegetables. Example meal: cooked rice (about 1 cup) with dal (about 1 cup) and curd (about ½ cup) provides roughly 400–550 kcal and 18–25 g protein; amounts vary widely with recipe and serving size. Add a protein-rich item to each meal and increase portions gradually if your weight and training are not progressing. These values are estimates, not lab measurements.')
  } else if (has(topic, /how much protein|protein.*(daily|per day|need|require)/)) {
    const range = context.weight ? `${round(context.weight * 1.4)}–${round(context.weight * 1.8)} g/day at ${context.weight} kg` : 'about 1.4–1.8 g per kg of body weight daily for many healthy adults doing regular resistance training'
    answers.push(`For regular resistance training, a useful general range is ${range}. Spread it across meals from foods you enjoy. Individual needs differ; if you have kidney disease or a prescribed diet, check with your clinician before increasing protein.`)
  } else if (has(topic, /protein|carbohydrate|carb|calorie|nutrition|food|diet|meal/)) {
    answers.push('Build meals around a protein food, a carbohydrate source, and vegetables or fruit. Examples include dal with rice, eggs with roti, or tofu/paneer with vegetables. Exact calories and macros depend on portion size and preparation; use package labels or a verified food database for precise tracking.')
  }

  if (asksSleep) {
    answers.push('For better recovery, keep sleep and wake times consistent, allow most adults 7–9 hours, and use a low-light wind-down routine. Reduce late caffeine if it affects your sleep. Persistent insomnia, unusual daytime sleepiness, or breathing problems during sleep merit medical advice.')
  }

  if (!answers.length && followUp && previousAnswer) {
    if (has(q, /without dumbbell|no dumbbell|without equipment|at home/)) answers.push(`For the previous suggestion, use bodyweight or household-load versions: incline/floor push-ups for presses, backpack rows for rows, and split squats or hip bridges for lower body. Keep the same sets and reps if they remain challenging with good form.`)
    else if (has(q, /what should i eat|eat after/)) answers.push('If you mean after the workout we discussed, choose a protein plus carbohydrate meal, such as curd and banana with oats, or dal with rice. Portions and nutrition vary; tell me your dietary preference if you want a tailored option.')
    else answers.push(`Following up on your previous question (${previousUser}), ${previousAnswer}`)
  }
  if (!answers.length) answers.push('I can help with workouts, exercise form, nutrition, sleep, recovery, and healthy routines. Please add one detail about what you want to know, and I’ll answer that directly. I can share general guidance but cannot diagnose medical conditions.')

  const answer = answers.join('\n\n')
  return context.name && (asksWorkout || asksNutrition || asksSleep) ? `${context.name}, ${goal}${answer}` : answer
}
