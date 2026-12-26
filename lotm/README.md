# Володар тайн, розділ 1: HD-2D анімація

Фанатська екранізація першого розділу. Усі спрайти, текстури, сцени, музика та ефекти згенеровані кодом із цієї теки.

- `src/script.json`: репліки (ru/uk) і паузи; `timeline.py` рахує з них таймінг за довжиною озвучки
- `src/sprites.js`, `kit.js`, `world.js`, `main.js`, `post.js`: персонажі, матеріали, декорації, режисура, постобробка (Three.js)
- `voice.py`, `audio.py`, `subs.py`: озвучка (Piper), музика й звуки, субтитри
- `out/`: готові відео

## Збірка

Потрібні node + playwright, `three@0.170`, ffmpeg, python з `numpy scipy piper-tts`, моделі Piper `ru_RU-ruslan`, `ru_RU-denis`, `uk_UA-ukrainian_tts` у `$MODELS`, шрифти PT Serif, Old Standard TT, Marck Script у `$FONTS`.

    ln -s <node_modules>/three/build src/three
    MODELS=... python3 voice.py && python3 timeline.py && python3 audio.py && python3 subs.py
    (cd src && python3 -m http.server 8124 &)
    (cd src && node render.js ../frames 1920 1080 0 1)
    FRAMES=frames FONTS=... OUT=. ./encode.sh

Перегляд кадру: `node still.js out.jpg 1 1280 720 moon:0.8` (сцена:частка).
