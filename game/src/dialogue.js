// Every spoken line in the game, picked by how far the puzzle has got. Anselm
// remembers what Mara has already done: what he says changes after the key, after
// the chest, and after the lamp is lit, so talking to him stays worth doing.

export const SPEAKER_MARA = 'Mara';
export const SPEAKER_ANSELM = 'Anselm';
export const SPEAKER_NARRATION = '';

/** The opening line, on the title screen and when play begins. */
export const OPENING_LINE = {
  speaker: SPEAKER_ANSELM,
  text: 'The lamp is dark, Mara, and the star-lens is gone from its cradle. Out in the black the ships are waiting on our light. Find the lens.',
};

/** What each hotspot says when clicked with empty hands, by progress (0, 1, 2). */
export const INSPECT_LINES = {
  table: [
    { speaker: SPEAKER_MARA, text: 'Coast charts, every rock inked in Anselm\u2019s own hand — and tucked under the pile, something hard and brass. A key!' },
    { speaker: SPEAKER_MARA, text: 'Coast charts, every rock inked in Anselm\u2019s own hand. The drawer hangs open where the key was.' },
    { speaker: SPEAKER_MARA, text: 'Coast charts, every rock inked in Anselm\u2019s own hand.' },
  ],
  lamp: [
    { speaker: SPEAKER_MARA, text: 'Cold and dark. The cradle is empty — without its lens the lamp is just brass.' },
    { speaker: SPEAKER_MARA, text: 'Cold and dark. The cradle is empty — without its lens the lamp is just brass.' },
    { speaker: SPEAKER_ANSELM, text: 'Burning steady as a hearth in summer. That is your doing, girl.' },
  ],
  chest: [
    { speaker: SPEAKER_MARA, text: 'Locked tight. The keyhole is a little gull, and the wood smells of salt and old rope.' },
    { speaker: SPEAKER_MARA, text: 'Locked tight. The keyhole is a little gull — the brass key ought to turn it.' },
    { speaker: SPEAKER_MARA, text: 'Empty now, save the smell of salt. The lens is home in the lamp.' },
  ],
};

/** What Anselm says when talked to, by progress. He remembers each step taken. */
export const TALK_LINES = {
  0: [
    { speaker: SPEAKER_ANSELM, text: 'Forty winters I kept this light, and now my hands shake too much for the climb. Start at the chart table, Mara. I hide things where I can still see them.' },
    { speaker: SPEAKER_ANSELM, text: 'The drawer in the chart table. I put the key there myself, before my memory went out with the tide.' },
  ],
  1: [
    { speaker: SPEAKER_ANSELM, text: 'The key! It opens the sea-chest by the door — your grandfather\u2019s chest. What is inside has waited for you.' },
    { speaker: SPEAKER_ANSELM, text: 'The chest, Mara. A gull for a keyhole. Turn it slow.' },
  ],
  2: [
    { speaker: SPEAKER_ANSELM, text: 'The star-lens! I ground it myself forty winters back, and it still holds the light like a caught breath. Set it in the lamp, girl.' },
    { speaker: SPEAKER_ANSELM, text: 'The lamp, Mara. The lens seats in its cradle, and then the whole coast sees us again.' },
  ],
  3: [
    { speaker: SPEAKER_ANSELM, text: 'There she burns — the light is back. The ships will find the harbour tonight, and it is your doing, Mara. Apprentice no longer.' },
    { speaker: SPEAKER_ANSELM, text: 'Hush. The far light answers ours. Two keepers, saying goodnight across the water.' },
  ],
};

/** Lines for using a carried object on a hotspot. */
export const USE_LINES = {
  keyOnChest: { speaker: SPEAKER_MARA, text: 'The key turns slow, a gull folding its wings — and there, wrapped in sailcloth, the star-lens!' },
  lensOnLamp: { speaker: SPEAKER_ANSELM, text: 'It catches — light! There she is, Mara. The light is back!' },
  keyOnLamp: { speaker: SPEAKER_MARA, text: 'No good here. The lamp wants its lens, not a key.' },
  lensOnChest: { speaker: SPEAKER_MARA, text: 'Glass is no key. The chest stays shut.' },
  keyOnTable: { speaker: SPEAKER_MARA, text: 'Nothing here wants a key. The drawer already stands open.' },
  lensOnTable: { speaker: SPEAKER_MARA, text: 'The charts want no lens. The lamp does.' },
  wrongPerson: { speaker: SPEAKER_ANSELM, text: 'Easy, girl. That does not belong there.' },
};

/** The short objective shown at the top of the screen, by progress. */
export const OBJECTIVES = [
  'Find the star-lens — begin at the chart table.',
  'The key opens the sea-chest.',
  'Set the star-lens in the oil lamp.',
  'The light is back!',
];

/** The end panel, shown once the lamp is lit. */
export const END_TITLE = 'The light is back!';
export const END_LINES = [
  'Mara lit the lamp, and the far light answered.',
  'The ships will find the harbour tonight.',
];
export const END_PROMPT = 'Press R or click to begin again';
