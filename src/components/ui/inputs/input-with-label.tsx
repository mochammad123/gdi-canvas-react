import { Typography } from '@knittotextile/react-ui';
import clsx from 'clsx';
import React, { useId } from 'react';
import Input from './input';
import { IInputProps } from './types';

export interface InputProps extends IInputProps {
  classNameWrapper?: string;
  classNameInput?: string;
  label: string;
}

const InputwithLabel = React.forwardRef<HTMLInputElement, InputProps>(({ classNameWrapper, classNameInput, label, id, ...props }, ref) => {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className={clsx('flex flex-col gap-y-0.5', classNameWrapper)} ref={ref}>
      <label htmlFor={inputId} className="inline-block cursor-pointer">
        <Typography as="global-report-title" className="text-black-100 dark:text-greyish-semi-white">
          {label}
        </Typography>
      </label>
      <Input id={inputId} className={classNameInput} aria-label={label} {...props} />
    </div>
  );
});
InputwithLabel.displayName = 'Input-WithLabel';

export default InputwithLabel;
