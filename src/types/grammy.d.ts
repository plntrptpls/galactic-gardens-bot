import { User } from './index';

declare module 'grammy' {
  interface Context {
    user?: User;
  }
}
