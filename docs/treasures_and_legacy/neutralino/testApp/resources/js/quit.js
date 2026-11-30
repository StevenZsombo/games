Neutralino.init();

Neutralino.events.on('windowClose', async (evt) => {
  evt.preventDefault();

  const a = await Neutralino.os.showMessageBox('Quit?', 'Close? (1/2)', 'YES_NO', 'QUESTION');
  if (a !== 'YES') return;

  const b = await Neutralino.os.showMessageBox('Quit?', 'Close? (2/2)', 'YES_NO', 'QUESTION');
  if (b === 'YES') await Neutralino.app.exit();
});