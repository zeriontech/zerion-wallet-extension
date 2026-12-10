import React from 'react';
export const EraseDataConfirmationDialog = React.forwardRef<HTMLDialogElement, any>((props, ref) => <dialog ref={ref} {...props}><h2>Erase all data?</h2><p>This action cannot be undone.</p></dialog>);
