from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from analytics.views import ReportTrendsView, ReportExportView
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

from core.views import (
    healthz,
    ContactSubmissionView,
    DemoRequestView,
    PartnershipRequestView,
    SitePasscodeStatusView,
    SitePasscodeVerifyView,
    SitePasscodeLockView,
)
from accounts.views import (
    CustomTokenObtainPairView,
    LogoutView,
    UserInviteViewSet,
    InviteAcceptView,
    UserViewSet,
    VerifyLoginOtpView,
    ResendLoginOtpView,
    CheckUsernameView,
    RequestLoginOtpView,
)
from companies.views import (
    CompanyRegistrationView,
    CompanyViewSet,
    CheckSlugView,
    CompanyBySlugView,
    BranchBySlugView,
    RegisterStep1View,
    InterestedCandidateViewSet,
    CompanyPlanConfigView,
    CompanyLogoUploadView,
    CompanyBranchAddView,
    CompanyBranchDeleteView,
    CompanyApplyToAllView,
)
from branches.views import BranchViewSet
from billing.views import PackageViewSet, UpgradeRequestViewSet
from audit.views import AuditLogViewSet
from queuing.views import (
    DeskViewSet,
    ServiceViewSet,
    DeskServiceViewSet,
    UserServiceViewSet,
    DeskStaffAssignmentViewSet,
    QueueMethodViewSet,
    QrCodeGenerateView,
    PublicJoinQueueView,
    VerifyLocationView,
    ManualTicketIssueView,
    TicketViewSet,
    PublicTrackingView,
    PublicDisplayView,
    PublicTicketCancelView,
    PublicTicketDetailView,
    PublicTicketFeedbackView,
    KotMessageTemplateViewSet,
    KotNotificationLogViewSet,
    OperatorAttendanceViewSet
)

router = DefaultRouter()
router.register("packages", PackageViewSet, basename="packages")
router.register("companies", CompanyViewSet, basename="companies")
router.register("interested-candidates", InterestedCandidateViewSet, basename="interested-candidates")
router.register("branches", BranchViewSet, basename="branches")
router.register("invites", UserInviteViewSet, basename="invites")
router.register("users", UserViewSet, basename="users")
router.register("upgrades", UpgradeRequestViewSet, basename="upgrades")
router.register("audit-logs", AuditLogViewSet, basename="audit-logs")

# Phase 2 ViewSets
router.register("desks", DeskViewSet, basename="desks")
router.register("services", ServiceViewSet, basename="services")
router.register("desk-services", DeskServiceViewSet, basename="desk-services")
router.register("user-services", UserServiceViewSet, basename="user-services")
router.register("desk-staff-assignments", DeskStaffAssignmentViewSet, basename="desk-staff-assignments")
router.register("queue-methods", QueueMethodViewSet, basename="queue-methods")
router.register("tickets", TicketViewSet, basename="tickets")
router.register("kot-message-templates", KotMessageTemplateViewSet, basename="kot-message-templates")
router.register("kot-notification-logs", KotNotificationLogViewSet, basename="kot-notification-logs")
router.register("operator/attendance", OperatorAttendanceViewSet, basename="operator-attendance")

# Phase 3 ViewSets
from notifications.views import AlertRuleViewSet, AlertEventViewSet, NotificationViewSet, NotificationTemplateViewSet
router.register("alert-rules", AlertRuleViewSet, basename="alert-rules")
router.register("alert-events", AlertEventViewSet, basename="alert-events")
router.register("notifications", NotificationViewSet, basename="notifications")
router.register("notification-templates", NotificationTemplateViewSet, basename="notification-templates")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("healthz", healthz, name="healthz"),
    path("", include("django_prometheus.urls")),
    
    # API Schema and docs
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    
    # Auth endpoints
    path("api/token/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair_root"),
    path("api/auth/login/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/request-otp/", RequestLoginOtpView.as_view(), name="request_login_otp"),
    path("api/auth/send-otp/", RequestLoginOtpView.as_view(), name="send_login_otp"),
    path("api/auth/verify-otp/", VerifyLoginOtpView.as_view(), name="verify_login_otp"),
    path("api/auth/verify-login-otp/", VerifyLoginOtpView.as_view(), name="verify_login_otp_alt"),
    path("api/auth/resend-otp/", ResendLoginOtpView.as_view(), name="resend_login_otp"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/auth/logout/", LogoutView.as_view(), name="token_blacklist"),
    path("api/users/check-username/", CheckUsernameView.as_view(), name="check_username"),
    path("api/accounts/check-username/", CheckUsernameView.as_view(), name="check_username_accounts"),

    
    # Onboarding & Invites
    path("api/companies/register/", CompanyRegistrationView.as_view(), name="company_register"),
    path("api/companies/register-step1/", RegisterStep1View.as_view(), name="company_register_step1"),
    path("api/companies/plan-config/", CompanyPlanConfigView.as_view(), name="company_plan_config"),
    path("api/companies/upload-logo/", CompanyLogoUploadView.as_view(), name="company_upload_logo"),
    path("api/companies/branches/add/", CompanyBranchAddView.as_view(), name="company_branch_add"),
    path("api/companies/branches/delete/", CompanyBranchDeleteView.as_view(), name="company_branch_delete"),
    path("api/companies/branches/<int:branch_idx>/delete/", CompanyBranchDeleteView.as_view(), name="company_branch_delete_idx"),
    path("api/companies/branches/apply-to-all/", CompanyApplyToAllView.as_view(), name="company_apply_to_all"),
    path("api/companies/check-slug/", CheckSlugView.as_view(), name="company_check_slug"),
    path("api/companies/by-slug/<str:company_slug>/", CompanyBySlugView.as_view(), name="company_by_slug"),
    path("api/companies/<str:company_slug>/branches/by-slug/<str:branch_slug>/", BranchBySlugView.as_view(), name="branch_by_slug"),
    path("api/invites/accept/", InviteAcceptView.as_view(), name="invite_accept"),
    path("api/contact/", ContactSubmissionView.as_view(), name="contact_submit"),
    path("api/demo-request/", DemoRequestView.as_view(), name="demo_request_submit"),
    path("api/partnership-request/", PartnershipRequestView.as_view(), name="partnership_request_submit"),

    # Site-wide passcode gate
    path("api/site-passcode/status/", SitePasscodeStatusView.as_view(), name="site_passcode_status"),
    path("api/site-passcode/verify/", SitePasscodeVerifyView.as_view(), name="site_passcode_verify"),
    path("api/site-passcode/lock/", SitePasscodeLockView.as_view(), name="site_passcode_lock"),
    
    # Phase 2 public & branch actions
    path("api/branches/<str:branch_id>/generate-qr/", QrCodeGenerateView.as_view(), name="generate_qr"),
    path("api/public/join/", PublicJoinQueueView.as_view(), name="public_join"),
    path("api/public/verify-location/", VerifyLocationView.as_view(), name="public_verify_location"),
    path("api/tickets/manual-issue/", ManualTicketIssueView.as_view(), name="tickets_manual_issue"),
    path("api/public/tracking/<str:tracking_code>/", PublicTrackingView.as_view(), name="public_tracking"),
    path("api/public/ticket/<str:ticket_id>/", PublicTicketDetailView.as_view(), name="public_ticket_detail"),
    path("api/public/tickets/<str:ticket_id>/", PublicTicketDetailView.as_view(), name="public_tickets_detail"),
    path("api/public/ticket/<str:tracking_code>/feedback/", PublicTicketFeedbackView.as_view(), name="public_ticket_feedback_singular"),
    path("api/public/tickets/<str:tracking_code>/feedback/", PublicTicketFeedbackView.as_view(), name="public_ticket_feedback"),
    
    # Phase 3 reporting actions
    path("api/reports/trends/", ReportTrendsView.as_view(), name="report_trends"),
    path("api/reports/export/", ReportExportView.as_view(), name="report_export"),
    
    # Router endpoints
    path("api/billing/", include("billing.urls")),
    path("api/", include("appointments.urls")),
    path("api/", include("kot.urls")),
    path("api/", include("display.urls")),
    path("api/", include(router.urls)),
]
