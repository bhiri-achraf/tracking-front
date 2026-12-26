import { Injectable, inject, signal } from '@angular/core';
import { Client } from '@stomp/stompjs';
import { EMPTY, Observable, firstValueFrom, shareReplay, switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';

// What the backend sends by itself, over a WebSocket (STOMP).
// All the pages share one connection: it opens with the first listener and closes after the last one.
@Injectable({ providedIn: 'root' })
export class LiveService {
  private readonly auth = inject(AuthService);
  private readonly isConnected = signal(false);

  // false: not connected yet, or the connection was lost
  readonly connected = this.isConnected.asReadonly();

  // Gives the client each time it is connected, and null when the connection is lost.
  // After that, it tries again by itself every 5 seconds.
  private readonly client$ = new Observable<Client | null>((subscriber) => {
    const client = new Client({
      brokerURL: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`,
      reconnectDelay: 5_000,
      // before each try: the token may be too old since the last one
      beforeConnect: async () => {
        const token = await this.freshToken();
        client.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      },
      onConnect: () => {
        this.isConnected.set(true);
        subscriber.next(client);
      },
      onWebSocketClose: () => {
        this.isConnected.set(false);
        subscriber.next(null);
      },
    });
    client.activate();

    return () => {
      this.isConnected.set(false);
      void client.deactivate();
    };
  }).pipe(shareReplay({ bufferSize: 1, refCount: true }));

  // Every message of a topic, for example '/topic/positions'
  watch<T>(topic: string): Observable<T> {
    return this.client$.pipe(
      switchMap((client) => {
        if (!client) {
          return EMPTY;
        }
        return new Observable<T>((subscriber) => {
          const subscription = client.subscribe(topic, (message) =>
            subscriber.next(JSON.parse(message.body)),
          );
          return () => {
            if (client.connected) {
              subscription.unsubscribe();
            }
          };
        });
      }),
    );
  }

  private async freshToken(): Promise<string | null> {
    if (this.auth.isTokenValid()) {
      return this.auth.accessToken();
    }
    try {
      return await firstValueFrom(this.auth.refresh());
    } catch {
      return null; // the backend refuses the connection, and we try again later
    }
  }
}
