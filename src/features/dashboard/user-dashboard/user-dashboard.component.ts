import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  ViewContainerRef,
  ComponentRef,
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { UserService } from 'src/services/user.services';
import { User } from 'src/models/user.model';
import { UserRole } from 'src/models/user.model';

type SortField = 'name' | 'email' | 'role';
type SortDir = 'asc' | 'desc';

@Component({
  selector: 'app-user-dashboard',
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserDashboardComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  @ViewChild('chartCanvas') chartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('modalHost', { read: ViewContainerRef })
  modalHost!: ViewContainerRef;

  users: User[] = [];
  filteredUsers: User[] = [];
  pagedUsers: User[] = [];

  // Search & Filter
  searchQuery = '';
  filterRole: UserRole | '' = '';

  // Pagination
  currentPage = 1;
  pageSize = 5;
  totalPages = 1;

  // Sorting
  sortField: SortField = 'name';
  sortDir: SortDir = 'asc';

  // Modal
  isModalOpen = false;
  isModalLoading = false;
  private modalRef: ComponentRef<any> | null = null;

  // Chart
  private chart: any = null;
  private chartLoaded = false;

  // Stats
  roleCounts: Record<UserRole, number> = { Admin: 0, Editor: 0, Viewer: 0 };

  private subscription = new Subscription();

  readonly ROLE_COLORS: Record<UserRole, string> = {
    Admin: '#1c4980',
    Editor: '#2a7dd1',
    Viewer: '#6ea8de',
  };

  constructor(
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subscription.add(
      this.userService.users$.subscribe((users) => {
        this.users = users;
        this.applyFilters();
        this.updateRoleCounts();
        if (this.chartLoaded) this.updateChart();
        this.cdr.markForCheck();
      })
    );
  }

  ngAfterViewInit(): void {
    this.loadChart();
  }

  // ── Chart ────────────────────────────────────────────────────────────────

  private async loadChart(): Promise<void> {
    const { Chart, ArcElement, Tooltip, Legend, PieController } = await import(
      'chart.js'
    );
    Chart.register(ArcElement, Tooltip, Legend, PieController);

    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const counts = this.roleCounts;
    this.chart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['Admin', 'Editor', 'Viewer'],
        datasets: [
          {
            data: [counts.Admin, counts.Editor, counts.Viewer],
            backgroundColor: ['#1c4980', '#2a7dd1', '#6ea8de'],
            borderColor: ['#ffffff', '#ffffff', '#ffffff'],
            borderWidth: 3,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              font: {
                family: "'DM Sans', sans-serif",
                size: 13,
                weight: 500,
              },
              color: '#383838',
              padding: 20,
              usePointStyle: true,
              pointStyleWidth: 10,
            },
          },
          tooltip: {
            backgroundColor: '#1c4980',
            titleFont: { family: "'DM Sans', sans-serif", size: 13 },
            bodyFont: { family: "'DM Sans', sans-serif", size: 13 },
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: (ctx: any) => {
                const total = ctx.dataset.data.reduce(
                  (a: number, b: number) => a + b,
                  0
                );
                const pct = total ? Math.round((ctx.parsed / total) * 100) : 0;
                return ` ${ctx.label}: ${ctx.parsed} (${pct}%)`;
              },
            },
          },
        },
      },
    });

    this.chartLoaded = true;
    this.cdr.markForCheck();
  }

  private updateChart(): void {
    if (!this.chart) return;
    const counts = this.roleCounts;
    this.chart.data.datasets[0].data = [
      counts.Admin,
      counts.Editor,
      counts.Viewer,
    ];
    this.chart.update('active');
  }

  private updateRoleCounts(): void {
    this.roleCounts = {
      Admin: this.users.filter((u) => u.role === 'Admin').length,
      Editor: this.users.filter((u) => u.role === 'Editor').length,
      Viewer: this.users.filter((u) => u.role === 'Viewer').length,
    };
  }

  getRoleCount(role: string): number {
    return this.roleCounts[role as UserRole] ?? 0;
  }

  // ── Filtering / Sorting / Pagination ─────────────────────────────────────

  applyFilters(): void {
    let result = [...this.users];

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q)
      );
    }

    if (this.filterRole) {
      result = result.filter((u) => u.role === this.filterRole);
    }

    // Sort
    result.sort((a, b) => {
      const va = a[this.sortField].toLowerCase();
      const vb = b[this.sortField].toLowerCase();
      const dir = this.sortDir === 'asc' ? 1 : -1;
      return va < vb ? -dir : va > vb ? dir : 0;
    });

    this.filteredUsers = result;
    this.totalPages = Math.max(1, Math.ceil(result.length / this.pageSize));
    if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
    this.updatePage();
  }

  updatePage(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    this.pagedUsers = this.filteredUsers.slice(start, start + this.pageSize);
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.currentPage = 1;
    this.applyFilters();
    this.cdr.markForCheck();
  }

  onFilterRole(role: UserRole | ''): void {
    this.filterRole = role;
    this.currentPage = 1;
    this.applyFilters();
    this.cdr.markForCheck();
  }

  onSort(field: SortField): void {
    if (this.sortField === field) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDir = 'asc';
    }
    this.applyFilters();
    this.cdr.markForCheck();
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.updatePage();
      this.cdr.markForCheck();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.updatePage();
      this.cdr.markForCheck();
    }
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.updatePage();
    this.cdr.markForCheck();
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  // ── Modal (Lazy-Loaded UserFormComponent) ─────────────────────────────────

  async openModal(): Promise<void> {
    this.isModalLoading = true;
    this.isModalOpen = true;
    this.cdr.markForCheck();

    // Lazy-load the UserFormModule
    const { UserFormModule } = await import(
      'src/features/user-form/user-form.module'
    );
    const { UserFormComponent } = await import(
      '../../user-form/user-form/user-form.component'
    );

    this.modalHost.clear();

    // Dynamically create the component
    this.modalRef = this.modalHost.createComponent(UserFormComponent);

    // Listen for submission event
    this.modalRef.instance.userAdded.subscribe(
      (userData: { name: string; email: string; role: UserRole }) => {
        this.userService.addUser(userData);
        this.closeModal();
      }
    );

    // Listen for cancel event
    this.modalRef.instance.cancelled.subscribe(() => {
      this.closeModal();
    });

    this.isModalLoading = false;
    this.cdr.markForCheck();
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.modalHost.clear();
    this.modalRef = null;
    this.cdr.markForCheck();
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.closeModal();
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  getRoleClass(role: UserRole): string {
    return role.toLowerCase();
  }

  getSortIcon(field: SortField): string {
    if (this.sortField !== field) return '↕';
    return this.sortDir === 'asc' ? '↑' : '↓';
  }

  trackByUser(_: number, user: User): string {
    return user.id;
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    if (this.chart) this.chart.destroy();
  }
}
