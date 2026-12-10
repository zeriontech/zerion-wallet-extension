export type FormChangeHandler<State> = <K extends keyof State>(key: K, value: State[K]) => void;
