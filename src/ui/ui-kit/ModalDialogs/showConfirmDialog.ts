export function showConfirmDialog(dialog: HTMLDialogElement): Promise<string> {
  dialog.showModal();
  return new Promise((resolve, reject) => {
    const finish = () => {
      const value = dialog.returnValue;
      value && value !== 'cancel' ? resolve(value) : reject(value);
      dialog.returnValue = '';
      dialog.removeEventListener('close', finish);
      dialog.removeEventListener('cancel', finish);
    };
    dialog.addEventListener('close', finish);
    dialog.addEventListener('cancel', finish);
  });
}
