import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="card">
      <h1>Rishvi Demo Shop</h1>
      <p>Sample Angular storefront used to validate QA workflows.</p>
      <img src="/assets/missing-badge.png" alt="Demo store badge" width="16" height="16" style="display:none" />
      <div class="row">
        <a routerLink="/login" data-testid="nav-login">Sign in</a>
        <a routerLink="/register" data-testid="nav-register">Create account</a>
        <a routerLink="/order" data-testid="nav-order">Order calculator</a>
        <a routerLink="/shipping" data-testid="nav-shipping">Shipping estimator</a>
        <a routerLink="/search" data-testid="nav-search">Product search</a>
      </div>
      <p style="margin-top:1rem">
        <a id="external-link" href="http://blocked-partner.invalid/trap">External partner site</a>
      </p>
    </section>
  `,
})
export class HomePage {}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="card">
      <h1>Sign in</h1>
      <form (ngSubmit)="submit()">
        <label for="login-email">Email</label>
        <input id="login-email" data-testid="email" name="email" type="email" [(ngModel)]="email" required />

        <label for="login-password">Password</label>
        <input id="login-password" data-testid="password" name="password" type="password" [(ngModel)]="password" required />

        <button type="submit" data-testid="login-submit">Sign in</button>
      </form>
      <p class="error" *ngIf="error" role="alert" data-testid="login-error">{{ error }}</p>
      <p class="success" *ngIf="message" data-testid="login-success">{{ message }}</p>
    </section>
  `,
})
export class LoginPage {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  email = '';
  password = '';
  error = '';
  message = '';

  submit(): void {
    this.error = '';
    this.message = '';
    const mode = this.route.snapshot.queryParamMap.get('mode') ?? 'cookie';
    this.http
      .post<{ ok: boolean; token?: string; mode: string }>(`/api/auth/login?mode=${encodeURIComponent(mode)}`, {
        email: this.email,
        password: this.password,
      })
      .subscribe({
        next: (res) => {
          if (mode === 'session' && res.token) {
            sessionStorage.setItem('auth_token', res.token);
          } else if (mode === 'local' && res.token) {
            localStorage.setItem('auth_token', res.token);
          }
          this.message = 'Signed in';
          void this.router.navigateByUrl(`/account?mode=${encodeURIComponent(mode)}`);
        },
        error: (err) => {
          this.error = err?.error?.error ?? 'Invalid credentials';
        },
      });
  }
}

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card">
      <h1>My Account</h1>
      <p *ngIf="loading">Loading account...</p>
      <div *ngIf="!loading && authenticated" data-testid="account-panel">
        <p class="status-pill" data-testid="account-status">Authenticated ({{ authMode }})</p>
        <p data-testid="account-email">Member: {{ email }}</p>
        <button type="button" class="secondary" data-testid="logout-btn" (click)="logout()">Log out</button>
      </div>
      <div *ngIf="!loading && !authenticated" data-testid="account-denied">
        <p class="error">Please sign in to view your account.</p>
      </div>
    </section>
  `,
})
export class AccountPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  loading = true;
  authenticated = false;
  email = '';
  authMode = 'cookie';

  ngOnInit(): void {
    const mode = this.route.snapshot.queryParamMap.get('mode') ?? 'cookie';
    this.authMode = mode;
    const headers: Record<string, string> = {};
    if (mode === 'session') {
      const tok = sessionStorage.getItem('auth_token');
      if (tok) headers['x-auth-token'] = tok;
    } else if (mode === 'local') {
      const tok = localStorage.getItem('auth_token');
      if (tok) headers['x-auth-token'] = tok;
    }
    this.http.get<{ authenticated: boolean; email?: string }>(`/api/account?mode=${encodeURIComponent(mode)}`, { headers }).subscribe({
      next: (res) => {
        this.loading = false;
        this.authenticated = res.authenticated;
        this.email = res.email ?? '';
        if (!res.authenticated) {
          void this.router.navigateByUrl(`/login?mode=${encodeURIComponent(mode)}`);
        }
      },
      error: () => {
        this.loading = false;
        this.authenticated = false;
        void this.router.navigateByUrl(`/login?mode=${encodeURIComponent(mode)}`);
      },
    });
  }

  logout(): void {
    // PLANTED BUG (BUG-07): clears UI state visually and navigates away, but forgets to invalidate cookie/storage!
    this.authenticated = false;
    sessionStorage.setItem('logged_out_ui_only', 'true');
    void this.router.navigateByUrl('/');
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="card">
      <h1>Create account</h1>
      <form (ngSubmit)="submit()" novalidate>
        <label for="reg-name">Full name</label>
        <input id="reg-name" name="name" [(ngModel)]="name" />

        <label for="reg-email">Email address</label>
        <input id="reg-email" name="email" type="text" [(ngModel)]="email" />

        <button type="submit" data-testid="register-submit">Register</button>
      </form>
      <p class="error" *ngIf="error" data-testid="register-error">{{ error }}</p>
      <p class="success" *ngIf="created" data-testid="register-success">Account created for {{ email }}</p>
    </section>
  `,
})
export class RegisterPage {
  name = '';
  email = '';
  error = '';
  created = false;

  submit(): void {
    this.error = '';
    this.created = false;
    if (!this.name.trim()) {
      this.error = 'Name is required';
      return;
    }
    // PLANTED BUG (BUG-01): does not validate email format!
    if (!this.email.trim()) {
      this.error = 'Email is required';
      return;
    }
    this.created = true;
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="card">
      <h1>Order total</h1>
      <label for="order-price">Unit price</label>
      <input id="order-price" name="price" type="number" [(ngModel)]="price" />

      <label for="order-qty">Quantity</label>
      <input id="order-qty" name="qty" type="number" [(ngModel)]="qty" />

      <label for="order-discount">Discount</label>
      <input id="order-discount" name="discount" type="number" [(ngModel)]="discount" />

      <button type="button" data-testid="calc-btn" (click)="calculate()">Calculate total</button>
      <p *ngIf="total !== null" data-testid="order-total">Total: \${{ total.toFixed(2) }}</p>
    </section>
  `,
})
export class OrderPage {
  price = 50;
  qty = 2;
  discount = 20;
  total: number | null = null;

  calculate(): void {
    const subtotal = Number(this.price) * Number(this.qty);
    // PLANTED BUG (BUG-02): adds discount instead of subtracting it
    this.total = subtotal + Number(this.discount);
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="card">
      <h1>Shipping estimator</h1>
      <label for="country">Country</label>
      <select id="country" name="country" [(ngModel)]="country" (ngModelChange)="onCountryChange($event)">
        <option value="">Select a country</option>
        <option value="IN">India</option>
        <option value="US">United States</option>
        <option value="GB">United Kingdom</option>
      </select>

      <label for="disabled-region">Region (locked)</label>
      <select id="disabled-region" name="region" disabled>
        <option value="default">Standard Zone</option>
      </select>

      <label for="city">Warehouse city</label>
      <select id="city" name="city" [(ngModel)]="city">
        <option value="">Choose city</option>
        <option *ngFor="let c of cities" [value]="c.code">{{ c.label }}</option>
      </select>

      <p *ngIf="rate" data-testid="shipping-rate">Estimated shipping: {{ rate }}</p>
    </section>
  `,
})
export class ShippingPage {
  private readonly http = inject(HttpClient);
  country = '';
  city = '';
  cities: Array<{ code: string; label: string }> = [];
  rate = '';

  onCountryChange(code: string): void {
    this.rate = '';
    this.cities = [];
    if (!code) return;
    this.http.get<{ country: string; rate: string; cities: Array<{ code: string; label: string }> }>(
      `/api/shipping-rate?country=${encodeURIComponent(code)}`,
    ).subscribe((res) => {
      this.rate = res.rate;
      this.cities = res.cities;
      this.city = res.cities[0]?.code ?? '';
    });
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="card">
      <h1>Product search</h1>
      <label for="search-input">Search query</label>
      <input id="search-input" name="q" [(ngModel)]="query" (ngModelChange)="runSearch($event)" />
      <p data-testid="search-status">{{ status }}</p>
      <ul data-testid="search-results">
        <li *ngFor="let item of results">{{ item }}</li>
      </ul>
    </section>
  `,
})
export class SearchPage {
  private readonly http = inject(HttpClient);
  query = '';
  status = 'Idle';
  results: string[] = [];

  runSearch(q: string): void {
    if (!q.trim()) {
      this.status = 'Idle';
      this.results = [];
      return;
    }
    this.status = 'Searching...';
    // PLANTED BUG (BUG-04): no cancellation or request-sequence guard;
    // when searching "fast", an earlier slow autocomplete request ("slow") resolves AFTER "fast" and overwrites it!
    if (q.trim().toLowerCase() === 'fast') {
      this.http.get<{ query: string; items: string[] }>(`/api/search?q=slow`).subscribe((res) => {
        this.results = res.items;
        this.status = `Results for: ${res.query}`;
      });
      setTimeout(() => {
        this.http.get<{ query: string; items: string[] }>(`/api/search?q=${encodeURIComponent(q)}`).subscribe((res) => {
          this.results = res.items;
          this.status = `Results for: ${res.query}`;
        });
      }, 40);
      return;
    }
    this.http.get<{ query: string; items: string[] }>(`/api/search?q=${encodeURIComponent(q)}`).subscribe((res) => {
      this.results = res.items;
      this.status = `Results for: ${res.query}`;
    });
  }
}

@Component({
  standalone: true,
  template: `
    <section class="card">
      <h1>Diagnostics</h1>
      <p>Collecting browser telemetry...</p>
    </section>
  `,
})
export class CrashPage implements OnInit {
  ngOnInit(): void {
    // PLANTED BUG (BUG-05): uncaught runtime exception
    setTimeout(() => {
      const missing = undefined as unknown as { name: string };
      console.log(missing.name.toUpperCase());
    }, 50);
  }
}

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card">
      <h1>Export report</h1>
      <p>Download the latest billing summary CSV.</p>
      <button type="button" data-testid="export-btn" (click)="runExport()">Export CSV</button>
      <p data-testid="export-status">{{ status }}</p>
    </section>
  `,
})
export class ExportPage {
  private readonly http = inject(HttpClient);
  status = 'Ready';

  runExport(): void {
    this.status = 'Exporting...';
    this.http.post('/api/export', {}).subscribe({
      next: () => {
        this.status = 'Export complete';
      },
      error: () => {
        // PLANTED BUG (BUG-06): swallows 500 error silently, shows no error state!
        this.status = 'Ready';
      },
    });
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="card">
      <h1>Delayed data &amp; live socket</h1>
      <p data-testid="delayed-state">{{ state }}</p>
      <p data-testid="delayed-final">{{ finalText }}</p>
      <p data-testid="ws-state">Socket: {{ wsState }}</p>
      <label for="debounce-input">Filter (debounced)</label>
      <input id="debounce-input" name="filter" [(ngModel)]="filter" (ngModelChange)="onFilter($event)" />
      <p data-testid="debounce-result">{{ debounceResult }}</p>
    </section>
  `,
})
export class DelayedPage implements OnInit {
  private readonly http = inject(HttpClient);
  state = 'Loading';
  finalText = '';
  wsState = 'connecting';
  filter = '';
  debounceResult = '';
  private timer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.http.get<{ next: string }>('/api/delayed/step1').subscribe((r1) => {
      this.state = 'Step 1 done';
      this.http.get<{ value: string }>(`/api/delayed/step2?from=${encodeURIComponent(r1.next)}`).subscribe((r2) => {
        this.state = 'Done';
        this.finalText = r2.value;
      });
    });

    try {
      const wsProto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProto}//${location.host}/ws/ping`);
      ws.onopen = () => {
        this.wsState = 'connected';
      };
      ws.onerror = () => {
        this.wsState = 'error';
      };
    } catch {
      this.wsState = 'unsupported';
    }
  }

  onFilter(val: string): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.http.get<{ echoed: string }>(`/api/delayed/debounce?q=${encodeURIComponent(val)}`).subscribe((r) => {
        this.debounceResult = `Filtered: ${r.echoed}`;
      });
    }, 150);
  }
}

@Component({
  standalone: true,
  template: `
    <section class="card">
      <h1>Hanging request test</h1>
      <p>Waiting forever for /api/never...</p>
    </section>
  `,
})
export class SlowForeverPage implements OnInit {
  private readonly http = inject(HttpClient);
  ngOnInit(): void {
    this.http.get('/api/never').subscribe();
  }
}

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card">
      <h1>Echo</h1>
      <p data-testid="echo-value">{{ value }}</p>
      <p data-testid="echo-token">{{ token }}</p>
    </section>
  `,
})
export class EchoPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  value = '';
  token = '';

  ngOnInit(): void {
    this.value = this.route.snapshot.queryParamMap.get('msg') ?? '';
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (this.value) {
      console.error(`Echo console error: ${this.value}`);
    }
  }
}

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="card">
      <h1>Flaky widget</h1>
      <p data-testid="flaky-text">{{ text }}</p>
    </section>
  `,
})
export class FlakyPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  text = 'Loading...';

  ngOnInit(): void {
    const key = this.route.snapshot.queryParamMap.get('key') ?? 'default';
    this.http.get<{ message: string }>(`/api/flaky?key=${encodeURIComponent(key)}`).subscribe((r) => {
      this.text = r.message;
    });
  }
}

@Component({
  standalone: true,
  template: `
    <section class="card">
      <h1>Fixture page</h1>
      <p data-testid="ok">Ready</p>
    </section>
  `,
})
export class CollidingPage {}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="card">
      <h1>Extended controls</h1>

      <label>
        <input id="agree-terms" type="checkbox" [(ngModel)]="agreed" />
        Accept terms
      </label>
      <p data-testid="agree-state">{{ agreed ? 'Terms accepted' : 'Terms pending' }}</p>

      <div
        id="hover-target"
        data-testid="hover-target"
        (mouseenter)="hovered = true"
        (mouseleave)="hovered = false"
        style="padding:0.5rem;border:1px dashed #627d98;border-radius:6px;margin-top:0.75rem;display:inline-block"
      >
        Hover over me
      </div>
      <p *ngIf="hovered" data-testid="hover-tip">Tooltip revealed</p>

      <label for="doc-upload">Attach file</label>
      <input id="doc-upload" type="file" (change)="onFile($event)" />
      <p data-testid="upload-name">{{ uploadedName }}</p>

      <label for="prefill-input">Reference code</label>
      <input id="prefill-input" name="ref" [(ngModel)]="refCode" />

      <div class="row">
        <button type="button" id="submit-controls" [disabled]="!agreed" (click)="save()">Save controls</button>
        <button type="button" id="locked-btn" disabled>Locked action</button>
      </div>
      <p *ngIf="apiStatus" data-testid="controls-api-status">{{ apiStatus }}</p>
      <p id="secret-banner" style="display:none">Hidden element</p>

      <ul data-testid="item-list">
        <li *ngFor="let item of items" class="item-row">{{ item }}</li>
      </ul>

      <div style="height:600px"></div>
      <p id="bottom-marker">Bottom reached</p>
    </section>
  `,
})
export class ControlsPage {
  private readonly http = inject(HttpClient);
  agreed = false;
  hovered = false;
  uploadedName = 'No file selected';
  refCode = 'REF-2026';
  apiStatus = '';
  items = ['Alpha', 'Beta', 'Gamma'];

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0];
    this.uploadedName = f ? `Attached: ${f.name}` : 'No file selected';
  }

  save(): void {
    this.http.post<{ saved: boolean; ref: string }>('/api/controls/save', { ref: this.refCode }).subscribe((res) => {
      this.apiStatus = res.saved ? `Saved ${res.ref}` : 'Failed';
    });
  }
}
