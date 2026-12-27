import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <nav aria-label="Primary navigation">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>
        <a routerLink="/login" routerLinkActive="active">Login</a>
        <a routerLink="/account" routerLinkActive="active">Account</a>
        <a routerLink="/register" routerLinkActive="active">Register</a>
        <a routerLink="/order" routerLinkActive="active">Order</a>
        <a routerLink="/shipping" routerLinkActive="active">Shipping</a>
        <a routerLink="/search" routerLinkActive="active">Search</a>
        <a routerLink="/export" routerLinkActive="active">Export</a>
        <a routerLink="/crash" routerLinkActive="active">Diagnostics</a>
      </nav>
      <main>
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
})
export class AppComponent {}
