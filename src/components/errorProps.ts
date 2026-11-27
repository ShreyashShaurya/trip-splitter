/** Props that link an input to its error, so screen readers read the error with the field. */
export function errorProps(errorId: string, message: string | undefined) {
  return message === undefined
    ? {}
    : { 'aria-invalid': true, 'aria-describedby': errorId };
}
