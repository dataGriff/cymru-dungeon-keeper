/** The halls: what is said before each, and after. */
export const levels = {
  cairn: {
    name: 'The Cairn',
    briefing:
      'The hall under the cairn is small, dry, and dug by better stewards than you. Arawn has ridden out with the Hunt and left the keys on the Heart. Three waves of mortals have heard. Dig, build a Lair and a Hatchery for the hounds, keep the Heart, and read the manual.',
    lesson: 'Hounds first. Then gold. Then a dog for the corridor.',
    ending: {
      won: {
        title: 'The hall stands.',
        text: 'The third wave has broken on the hounds and the stair is quiet. It was a small war in a small hall, and both are still yours. When Arawn sends to ask, say that the fires are lit.',
      },
      lost: {
        title: 'The Heart is struck.',
        text: 'It was a small hall under a small hill, and a few farmers and a knight have put it out. The manual has known better stewards do worse on their first night, and has the goodness not to say who.',
      },
    },
  },
  seam: {
    name: 'The Seam',
    briefing:
      'This hall is poor. The rock here was worked out by the old Coblynau and what is left is thin, so every coin must be carried to a vault before it is yours, and the mortals know the way to a pile as well as you do. Build the Treasury early and keep it near the Heart. A Pwca will come for it, which is a compliment of a sort, and so will a man with a sack, which is not.',
    lesson: 'Gold is only gold in a vault, and a Pwca counts it too.',
    ending: {
      won: {
        title: 'Every coin counted.',
        text: 'The last of them is gone, and what is in the vault is yours, less what the Pwca counted for itself. The old Coblynau said there was nothing left here worth digging. Somebody should tell them.',
      },
      lost: {
        title: 'The lamps go out.',
        text: 'There was never much gold in this rock, and now there is nobody to dig it. The mortals had expected more, and have said so to each other all the way up the stair.',
      },
    },
  },
  pool: {
    name: 'The Pool',
    briefing:
      'Water has found the hall: two black pools, cold enough to take the skin off a hand, and something has been composing its grievances at the bottom of the deeper one. Dig to the water and the Afanc will consider you; lay a third Pool tile and the Ceffyl Dŵr will consider the Afanc. The lord of the cantref above has come to see about the noise, and he has hired a miner who does not care for corridors. And somebody has seen a big man with mud on his boots, asking what sort of dogs you keep.',
    lesson: 'The water-beasts, and what they think of each other.',
    ending: {
      won: {
        title: 'The water is still.',
        text: 'The lord of the cantref came about the noise, and there is no more noise. Whatever is at the bottom of the deeper pool has asked that it be kept that way.',
      },
      lost: {
        title: 'The water keeps it.',
        text: 'Steel found the Heart, and the pools have come up over the floor to cover what is left. The Afanc is composing something about it, and it does not come out of it badly.',
      },
    },
  },
  court: {
    name: 'The Fair Court',
    briefing:
      'The Tylwyth Teg have taken an interest, which is never free. Their emissary will come whenever the vault is worth a visit, and it will sell you a ward on the Gate or a blessing on the hall at prices it considers fair. The mortals, meanwhile, have found a saint, or part of one. Nothing of yours will fight near the box he is carried in. There is a harper with them too, and tired hounds are fond of music. Kill the bearer first, from outside the circle, see that everyone has slept, and do not let the Pwca near the emissary.',
    lesson: 'Terms with the Fair Folk; the hush of a relic.',
    ending: {
      won: {
        title: 'The terms are met.',
        text: 'The box and the harp have both stopped, and the cantref is out of lords for this year. The Fair Folk thought it very well done, and will say so for ever, which is the difficulty with them.',
      },
      lost: {
        title: 'The Court rises.',
        text: 'The Heart went out in the middle of a verse. The Fair Folk had left some time before, as they do, and taken the good weather with them.',
      },
    },
  },
  hunt: {
    name: 'The Hunt Returns',
    briefing:
      'Word has come down the stair ahead of the mortals: Arawn is riding home, and the Hunt with him, and they will be at the Gate in a little under five minutes. Every lord with a grudge and a priest with a relic has heard the same and means to be at the Heart first, and so does the one king in Annwn who is not Arawn. You do not have to win. You have to hold. When the horns sound, get out of the way of the hounds.',
    lesson: 'Hold until the horns.',
    ending: {
      won: {
        title: 'Arawn is home.',
        text: 'The horns stop. The last of the mortals is somewhere up the stair with the hounds behind him, and Arawn, lord of Annwn, comes down with the frost still on him and looks round his hall.',
      },
      lost: {
        title: 'He came home to this.',
        text: 'The horns were already on the road when the Heart went out. He has lit it again, and he has not asked for the keys. The mortals will be back, and so, he supposes, will you.',
      },
    },
  },
  sandbox: {
    name: 'Sandbox {seed}',
    briefing: 'A hall nobody dug on purpose. Seed {seed}. The waves do not stop. See how long you can keep it.',
    lesson: 'Free play.',
  },
  day: {
    name: 'The Hall of {day}',
    briefing: 'A hall nobody dug on purpose. It is the same for everybody today, and gone tomorrow. The waves do not stop. See how long you can keep it.',
    lesson: 'Free play.',
  },
  siege: {
    name: 'The Siege',
    briefing: 'Free play on the Pool. Two Gates, lords, and the bearer.',
    lesson: 'Everything at once.',
  },
};

/** Schedules in the printed manual. */
export const schedules = {
  cairn: 'The Cairn',
  siege: 'The Siege',
};
