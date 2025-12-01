import { Provider } from '@nestjs/common';
import { MOCK_USERS_DB } from './mock-users.data';

export const MOCK_USERS_TOKEN = 'MOCK_USERS_DB';

export const MockUsersProvider: Provider = {
  provide: MOCK_USERS_TOKEN,
  useValue: MOCK_USERS_DB,
};
