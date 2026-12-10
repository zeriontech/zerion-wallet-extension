import { postInfo } from '../postInfo';
import type { PerpUserRole, PerpUserRolePayload } from './perp-user-role.types';
export const perpUserRole = (payload: PerpUserRolePayload) =>
  postInfo<PerpUserRole>({ type: 'userRole', user: payload.address });
