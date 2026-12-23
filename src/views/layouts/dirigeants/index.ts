import { WithAuth } from '../../../utils/middleware/index.ts';
import { Directory, Detail } from './Dirigeants.tsx';
export const Dirigeants = WithAuth(Directory);
export const DirigeantDetail = WithAuth(Detail);
