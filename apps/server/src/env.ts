import type { Limiters } from './guard.ts';
import type { QueueObject } from './queue-object.ts';
import type { RoomObject } from './room-object.ts';

export interface Env extends Limiters {
  ASSETS: Fetcher;
  ROOMS: DurableObjectNamespace<RoomObject>;
  QUEUE: DurableObjectNamespace<QueueObject>;
}
