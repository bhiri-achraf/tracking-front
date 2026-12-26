import { Injectable, inject, signal } from '@angular/core';
import { Client } from '@stomp/stompjs';
import { Observable, firstValueFrom } from 'rxjs';
import { TrolleyPosition } from '../../features/trolleys/trolleys.api';
import { AuthService } from '../auth/auth.service';

// The positions that the backend sends by itself, over a WebSocket (STOMP).
@Injectable({ providedIn: 'root' })
export class LivePositionsService {
  private readonly auth = inject(AuthService);
  private readonly isConnected = signal(false);

  // false: not connected yet, or the connection was lost
  readonly connected = this.isConnected.asReadonly();

  // Connects on subscribe, disconnects on unsubscribe.
  // After a lost connection, it tries again by itself every 5 seconds.
  positions(): Observable<TrolleyPosition> {
    return new Observable((subscriber) => {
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
          client.subscribe('/topic/positions', (message) =>
            subscriber.next(JSON.parse(message.body)),
          );
        },
        onWebSocketClose: () => this.isConnected.set(false),
      });
      client.activate();

      return () => {
        this.isConnected.set(false);
        void client.deactivate();
      };
    });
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
