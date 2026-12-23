import { contact } from './legal.js'
import { labels } from '../receiver/catalog.js'

export function news(world) {
  return `<h2 id="title">What's new</h2>
    <button class="circle exit" data-act="close" aria-label="Close"><svg><use href="#i-back"/></svg></button>
    <p class="where">Levels 7–36</p>
    <section class="release">
      <strong>30 new levels!</strong>
      <p>Ride waves, bounce on springs, dodge trains and outrun dino stomps. Clear four in each chapter to open the next. Beat all 30 for a crown!</p>
      <button class="underline privacy" data-act="levels">See levels</button>
    </section>
    <p class="where">Levels 7–12</p>
    <section class="release">
      <strong>Snack City</strong>
      <p>Start with Corner Café. Clear four to chase the burger. Win all six for the City champ badge.</p>
    </section>
    <p class="where">December 23, 2026</p>
    <section class="release">
      <strong>Tap to move!</strong>
      <p>Tap a spot and your monster will turn and walk there. Tap again to change course. Drag still works!</p>
      <div class="trio">${world.thumb.slice(6, 9).map(src => '<img alt="" src="' + src + '">').join('')}</div>
      <strong>Three new friends</strong>
      <p>Try Pip right away. Unlock Bubbles at rank 2 and Ziggy at rank 6.</p>
      <button class="underline privacy" data-act="characters">Meet the crew</button>
    </section>
    <p>New home music! Tap the speaker to mute it.</p>
    <button class="underline privacy" data-act="feedback">Give feedback</button>
    <details class="policy"><summary>Earlier · Wild West</summary>
      <p>Dodge tumbleweeds, grab horseshoes and chase the Bandit Bean.</p>
    </details>
    <details class="policy"><summary>Earlier · Island obstacles</summary>
      <p>Cars push back! Each island has its own trick. Get big enough to smash through.</p>
    </details>
    <details class="policy"><summary>Earlier · XP and badges</summary>
      <p>Earn XP, collect badges and unlock new friends as you play.</p>
    </details>
    <div class="actions"><button class="action" data-act="close">Got it</button></div>`
}

export function feedback(level, online, a, b) {
  return `<h2 id="title">Feedback</h2>
    <p class="where">${level}</p>
    ${online ? `<p>Adults only. What did you think?</p>
    <div class="ratings">${labels.feedback.map(choice =>
      '<label><input type="radio" name="rating" value="' + choice + '"><span>' + choice + '</span></label>'
    ).join('')}</div>
    <p class="finePrint">Send one choice, this level and platform to PostHog through our server. Your sharing setting stays the same. Your answer below stays here.</p>
    <label for="adultAnswer">What is ${a} × ${b}?</label>
    <input id="adultAnswer" type="text" inputmode="numeric" autocomplete="off" maxlength="3" size="4">
    <p id="gateError" role="status"></p>
    <div class="actions"><button class="action" data-act="sendFeedback">Send</button></div>`
    : '<p>Parents and adult players can send feedback to ' + contact + '. Please leave out children’s personal details.</p>'}
    <button class="underline privacy" data-act="close">Close</button>`
}
