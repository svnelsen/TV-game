"use strict";

window.MonkeyVictory = (() => {
  const minimumDuration = 2750;
  const rewards = Array.from({length:15}, (_, index) => {
    const image = new Image();
    const number = String(index + 1).padStart(2, "0");
    image.src = "assets/characters/monkey_win_" + number + (index === 0 ? ".webp" : ".jpg");
    void image.decode().catch(() => {});
    return image;
  });
  let remaining = [];
  let previous;

  function nextReward() {
    if (!remaining.length) {
      remaining = [...rewards];
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }
      if (remaining.length > 1 && remaining.at(-1) === previous) {
        const last = remaining.length - 1;
        const index = Math.floor(Math.random() * last);
        [remaining[index], remaining[last]] = [remaining[last], remaining[index]];
      }
    }
    previous = remaining.pop();
    return previous.src;
  }

return {nextReward,rewards};})();