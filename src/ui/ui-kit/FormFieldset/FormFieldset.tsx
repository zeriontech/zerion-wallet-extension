import React from 'react';
export const FormFieldset = React.forwardRef<
  HTMLFieldSetElement,
  Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'title'> & {
    title: React.ReactNode;
    endTitle?: React.ReactNode;
    startInput: React.ReactNode;
    endInput?: React.ReactNode;
    startDescription?: React.ReactNode;
    endDescription?: React.ReactNode;
    unstyled?: boolean;
    inputSelector?: string;
  }
>(
  (
    {
      title,
      endTitle,
      startInput,
      endInput,
      startDescription,
      endDescription,
      inputSelector,
      unstyled: _unstyled,
      ...props
    },
    ref,
  ) => (
    <fieldset
      ref={ref}
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        if (event.target === event.currentTarget)
          (
            event.currentTarget.querySelector(inputSelector ?? 'input') as HTMLElement | null
          )?.focus();
      }}
    >
      <div>
        <span>{title}</span>
        <span>{endTitle}</span>
      </div>
      <div>
        <span>{startInput}</span>
        <span>{endInput}</span>
      </div>
      <div>
        <span>{startDescription}</span>
        <span>{endDescription}</span>
      </div>
    </fieldset>
  ),
);
