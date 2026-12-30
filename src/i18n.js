// Translations. To add a language: copy the `en` block, translate it, and add a button in color.html and studio.html.
export const DICT = {
  en: {
    fromPhoto: 'From photo',
    'tab.library': 'Library', 'tab.mine': 'My pictures', 'tab.done': 'Finished', 'tab.studio': 'Picture Studio',
    'empty.mine': 'Turn a photo into a picture to color with “From photo”, or make a new one in the Picture Studio.',
    'empty.done': 'Nothing finished yet. Pick a picture and start coloring!',
    'aria.back': 'Back to gallery', 'aria.level': 'Change difficulty', 'aria.fit': 'Show whole picture',
    'aria.hint': 'Find a spot to color', 'aria.options': 'Options', 'aria.color': 'Color {n}', 'aria.lang': 'Language',
    loading: 'Preparing picture…',
    'done.title': 'Beautiful!', 'done.replay': 'Replay', 'done.save': 'Save image', 'done.gallery': 'Gallery',
    'card.done': 'Done',
    'create.title': 'New picture', 'create.name': 'Name', 'create.colors': 'Colors',
    'create.hint': 'You’ll choose the difficulty when you start coloring.', 'create.ok': 'Create', 'create.default': 'My picture',
    cancel: 'Cancel',
    'level.title': 'Choose difficulty', 'level.counting': 'counting areas…', 'level.count': '{a} areas · {c} colors',
    'lv0.name': 'Relaxed', 'lv0.desc': 'Big areas, tiny details merged away',
    'lv1.name': 'Balanced', 'lv1.desc': 'The picture as drawn, large areas split a little',
    'lv2.name': 'Challenging', 'lv2.desc': 'Lots of small areas to hunt for',
    'menu.restart': 'Start over / change difficulty', 'menu.again': 'Color it again', 'menu.delete': 'Delete picture',
    'status.done': 'Finished · {lv}', 'status.progress': '{pct}% colored · {lv}',
    'restart.title': 'Start over?',
    'restart.msg': 'Your coloring on this picture will be cleared, and you can pick a new difficulty.',
    'restart.ok': 'Start over',
    'delete.title': 'Delete “{name}”?', 'delete.msg': 'The picture and your progress are removed from this device.',
    'delete.ok': 'Delete',
    'switch.title': 'Switch to {lv}?', 'switch.msg': 'This restarts “{name}” from the beginning.',
    'switch.ok': 'Switch and restart',
    'toast.openFail': 'Could not open this picture', 'toast.pickColor': 'Pick a color first',
    'toast.readFail': 'That image could not be read', 'toast.saveFail': 'Could not save — storage may be full',
    'app.name': 'Coloring Book', install: 'Install',
    'studio.style': 'Style', 'studio.palette': 'Colors', 'studio.variation': 'Variation', 'studio.new': 'New variation',
    'studio.prev': 'Previous variation', 'studio.next': 'Next variation', 'studio.number': 'Number of the variation',
    'studio.picture': 'Picture', 'studio.puzzle': 'To color ({lv})', 'studio.areas': '{lv}: {n} areas', 'studio.colors': '{n} colors',
    'studio.counting': 'counting areas…', 'studio.bad': 'This picture could not be prepared', 'studio.name': 'Name',
    'studio.keep': 'Keep it', 'studio.start': 'Color it', 'studio.kept': 'Kept in “My pictures”', 'studio.back': 'To the pictures',
  },
  de: {
    fromPhoto: 'Aus Foto',
    'tab.library': 'Bibliothek', 'tab.mine': 'Meine Bilder', 'tab.done': 'Fertig', 'tab.studio': 'Bilder-Studio',
    'empty.mine': 'Mach mit „Aus Foto“ aus einem Foto ein Bild zum Ausmalen, oder erstelle im Bilder-Studio ein neues.',
    'empty.done': 'Noch nichts fertig. Such dir ein Bild aus und fang an zu malen!',
    'aria.back': 'Zurück zur Galerie', 'aria.level': 'Schwierigkeit ändern', 'aria.fit': 'Ganzes Bild zeigen',
    'aria.hint': 'Stelle zum Ausmalen finden', 'aria.options': 'Optionen', 'aria.color': 'Farbe {n}', 'aria.lang': 'Sprache',
    loading: 'Bild wird vorbereitet…',
    'done.title': 'Wunderschön!', 'done.replay': 'Nochmal ansehen', 'done.save': 'Bild speichern', 'done.gallery': 'Galerie',
    'card.done': 'Fertig',
    'create.title': 'Neues Bild', 'create.name': 'Name', 'create.colors': 'Farben',
    'create.hint': 'Die Schwierigkeit wählst du, wenn du mit dem Malen beginnst.', 'create.ok': 'Erstellen',
    'create.default': 'Mein Bild',
    cancel: 'Abbrechen',
    'level.title': 'Schwierigkeit wählen', 'level.counting': 'Felder werden gezählt…', 'level.count': '{a} Felder · {c} Farben',
    'lv0.name': 'Entspannt', 'lv0.desc': 'Große Felder, kleine Details zusammengefasst',
    'lv1.name': 'Ausgewogen', 'lv1.desc': 'Das Bild wie gezeichnet, große Flächen leicht unterteilt',
    'lv2.name': 'Knifflig', 'lv2.desc': 'Viele kleine Felder zum Suchen',
    'menu.restart': 'Neu beginnen / Schwierigkeit ändern', 'menu.again': 'Nochmal ausmalen', 'menu.delete': 'Bild löschen',
    'status.done': 'Fertig · {lv}', 'status.progress': '{pct} % ausgemalt · {lv}',
    'restart.title': 'Neu beginnen?',
    'restart.msg': 'Dein Fortschritt bei diesem Bild wird gelöscht, und du kannst eine neue Schwierigkeit wählen.',
    'restart.ok': 'Neu beginnen',
    'delete.title': '„{name}“ löschen?', 'delete.msg': 'Das Bild und dein Fortschritt werden von diesem Gerät entfernt.',
    'delete.ok': 'Löschen',
    'switch.title': 'Zu „{lv}“ wechseln?', 'switch.msg': '„{name}“ beginnt dann wieder von vorn.',
    'switch.ok': 'Wechseln und neu beginnen',
    'toast.openFail': 'Dieses Bild konnte nicht geöffnet werden', 'toast.pickColor': 'Wähle zuerst eine Farbe',
    'toast.readFail': 'Dieses Bild konnte nicht gelesen werden',
    'toast.saveFail': 'Speichern fehlgeschlagen – der Speicher ist evtl. voll',
    'app.name': 'Malbuch', install: 'Installieren',
    'studio.style': 'Art', 'studio.palette': 'Farben', 'studio.variation': 'Variante', 'studio.new': 'Neue Variante',
    'studio.prev': 'Vorige Variante', 'studio.next': 'Nächste Variante', 'studio.number': 'Nummer der Variante',
    'studio.picture': 'Bild', 'studio.puzzle': 'Zum Ausmalen ({lv})', 'studio.areas': '{lv}: {n} Felder', 'studio.colors': '{n} Farben',
    'studio.counting': 'Felder werden gezählt…', 'studio.bad': 'Dieses Bild konnte nicht vorbereitet werden', 'studio.name': 'Name',
    'studio.keep': 'Behalten', 'studio.start': 'Ausmalen', 'studio.kept': 'Liegt jetzt in „Meine Bilder“', 'studio.back': 'Zu den Bildern',
    // built-in pictures
    'scene.s-mandala': 'Lotus-Mandala', 'scene.s-sunset': 'Sonnenuntergang in den Bergen',
    'scene.s-balloons': 'Ballonfestival', 'scene.s-reef': 'Korallenriff', 'scene.s-glass': 'Buntglasfenster',
    'scene.s-lighthouse': 'Leuchtturmbucht', 'scene.s-butterfly': 'Schmetterling im Garten',
    'scene.s-cottage': 'Gemütliches Häuschen', 'scene.s-sunflowers': 'Sonnenblumen', 'scene.s-nightcat': 'Katze im Mondschein',
  },
};

export const LANGS = Object.keys(DICT);

let lang = (() => {
  try {
    const saved = localStorage.getItem('gbcb:lang');
    if (saved && DICT[saved]) return saved;
  } catch { /* ignore */ }
  return (navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
})();

export const getLang = () => lang;

export function setLang(l) {
  if (!DICT[l]) return;
  lang = l;
  try { localStorage.setItem('gbcb:lang', l); } catch { /* ignore */ }
  applyStatic();
}

/** Translate a key; `{name}` placeholders are filled from vars. Falls back to English, then `fallback`. */
export function t(key, vars = {}, fallback = key) {
  const s = DICT[lang][key] ?? DICT.en[key] ?? fallback;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

/** Display name of a picture (built-in scene, library file with optional name_de, or user photo). */
export function nameOf(x) {
  if (x.scene) return t('scene.' + x.scene.id, {}, x.scene.name);
  if (x.names) return x.names[lang] || x.names.en;
  return x.name;
}

/** Fill in elements marked with data-i18n (text) and data-i18n-aria (aria-label). */
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  root.querySelectorAll('[data-lang]').forEach((el) => el.classList.toggle('on', el.dataset.lang === lang));
}
