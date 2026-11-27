using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using Gaply.Application.Abstractions.Authorization;
using Gaply.Application.Abstractions.Jobs;
using Gaply.Application.Abstractions.Logging;
using Gaply.Application.Abstractions.Repository;
using Gaply.Application.Abstractions.Repository.UnitOfWork;
using Gaply.Application.AuditLogs;
using Gaply.Application.AuditLogs.Interfaces;
using Gaply.Application.Auth;
using Gaply.Application.Auth.Interfaces;
using Gaply.Application.Authorizations;
using Gaply.Application.Authorizations.Interfaces;
using Gaply.Application.BackgroundJobs;
using Gaply.Application.BackgroundJobs.Handlers;
using Gaply.Application.BackgroundJobs.Interfaces;
using Gaply.Application.Champions;
using Gaply.Application.Champions.Interfaces;
using Gaply.Application.Common.Caching;
using Gaply.Application.Common.Concurrency;
using Gaply.Application.Common.Time;
using Gaply.Application.GameData;
using Gaply.Application.GameData.Interfaces;
using Gaply.Application.Interfaces;
using Gaply.Application.Items;
using Gaply.Application.Items.Interfaces;
using Gaply.Application.LiveGames;
using Gaply.Application.LiveGames.Interfaces;
using Gaply.Application.Matches;
using Gaply.Application.Matches.Interfaces;
using Gaply.Application.Profiles;
using Gaply.Application.Players;
using Gaply.Application.Ranking;
using Gaply.Application.Ranking.Interfaces;
using Gaply.Application.ServerStatus;
using Gaply.Application.ServerStatus.Interfaces;
using Gaply.Application.Players.Interfaces;
using Gaply.Application.Profiles.Interfaces;
using Gaply.Application.Riot.Interfaces;
using Gaply.Application.Users;
using Gaply.Application.Users.Interfaces;
using Gaply.Domain.Constants;
using Gaply.Domain.Interfaces.Authenticate;
using Gaply.Infra.Data.Auditing;
using Gaply.Infra.Data.Cache;
using Gaply.Infra.Data.Context;
using Gaply.Infra.Data.Context.Seeding;
using Gaply.Infra.Data.Email;
using Gaply.Infra.Data.Identity;
using Gaply.Infra.Data.Identity.AuthenticateService;
using Gaply.Infra.Data.Identity.Authorization;
using Gaply.Infra.Data.Logging;
using Gaply.Infra.Data.Repositories;
using Gaply.Infra.Data.Repositories.AuditLogs;
using Gaply.Infra.Data.Repositories.BackgroundJobRuns;
using Gaply.Infra.Data.Repositories.Items;
using Gaply.Infra.Data.Repositories.Matches;
using Gaply.Infra.Data.Repositories.ServerStatus;
using Gaply.Infra.Data.Repositories.Players;
using Gaply.Infra.Data.Repositories.UnitOfWork;
using Gaply.Infra.Data.Riot;
using Gaply.Workers.Dispatch;
using Gaply.Workers.Monitoring;
using Gaply.Workers.Triggers.Enqueued.BackgroundJobs;
using Gaply.Workers.Triggers.Enqueued.Items;
using Gaply.Workers.Triggers.Recurring.GameData;
using Gaply.Workers.Triggers.Recurring.Matches;
using Gaply.Workers.Triggers.Recurring.Ranking;
using Gaply.Workers.Triggers.Recurring.ServerStatus;
using Gaply.Workers.Triggers.Recurring.Items;
using Gaply.Workers.Wrappers.Recurring.GameData;
using Gaply.Workers.Wrappers.Recurring.Items;
using Gaply.Workers.Wrappers.Recurring.Matches;
using Gaply.Workers.Wrappers.Recurring.Ranking;
using Gaply.Workers.Wrappers.Recurring.ServerStatus;

namespace Gaply.Infra.IoC
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfra(this IServiceCollection services, IConfiguration config)
        {
            AppTime.Configure(config["App:TimeZone"], config["App:WindowsTimeZone"]);

            // Logging
            services.AddSingleton(sp => new ApplicationLogMetadata(
                config["App:Name"] ?? ApplicationLogMetadata.DefaultApplication,
                sp.GetRequiredService<IHostEnvironment>().EnvironmentName));
            if (string.Equals(config["Logging:ApplicationLog:Format"], "Json", StringComparison.OrdinalIgnoreCase))
                services.AddSingleton<IApplicationLogWriter, ConsoleApplicationLogWriter>();
            else
                services.AddSingleton<IApplicationLogWriter, TextApplicationLogWriter>();
            services.AddScoped<ILogContextStore, LogContextStore>();
            services.AddScoped<IApplicationLoggerFactory, ApplicationLoggerFactory>();

            // Data
            services.AddScoped<AuditSaveChangesInterceptor>();

            services.AddDbContext<AppDbContext>((sp, options) =>
                DatabaseProvider.Configure(options, config)
                    .AddInterceptors(sp.GetRequiredService<AuditSaveChangesInterceptor>()));

            // Identity
            services.AddIdentity<ApplicationUser, ApplicationRole>(options =>
            {
                options.Password.RequireDigit = true;
                options.Password.RequiredLength = 6;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = false;
                options.Password.RequireLowercase = false;
                options.User.RequireUniqueEmail = true;
            })
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();

            var jwtSettings = config.GetSection("JWT");
            var secretKey = jwtSettings["SecretKey"];

            if (string.IsNullOrWhiteSpace(secretKey))
                throw new InvalidOperationException(
                    "JWT:SecretKey não configurado. Defina a variável de ambiente JWT__SecretKey.");

            services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.ASCII.GetBytes(secretKey)),
                    ValidateIssuer = true,
                    ValidIssuer = jwtSettings["Issuer"],
                    ValidateAudience = true,
                    ValidAudience = JwtAudiences.Api,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };
            });

            services.AddAuthorization();
            services.AddHttpContextAccessor();

            // Cache
            services.AddHybridCache();
            services.AddScoped<ICacheClient, CacheClient>();

            // Auth e acesso
            services.AddScoped<IAuthenticateService, AuthenticateService>();
            services.AddScoped<IAuthAppService, AuthAppService>();
            services.AddScoped<IProfileAppService, ProfileAppService>();
            services.AddScoped<IPermissionDefinitionProvider, PermissionDefinitionProvider>();
            services.AddScoped<IPermissionChecker, PermissionChecker>();
            services.AddScoped<IPermissionManager, PermissionManager>();
            services.AddScoped<IRoleManagementService, RoleManagementService>();
            services.AddScoped<IAuthorizationAppService, AuthorizationAppService>();
            services.AddScoped<IUserAppService, UserAppService>();
            services.AddScoped<IAuditLogAppService, AuditLogAppService>();
            services.AddScoped<SeedData>();

            // Services
            services.AddScoped<IItemAppService, ItemAppService>();
            services.AddSingleton<GameDataStore>();
            services.AddScoped<IGameDataAppService, GameDataAppService>();
            services.AddScoped<IPlayerAppService, PlayerAppService>();
            services.AddScoped<IMatchAppService, MatchAppService>();
            services.AddSingleton<KeyedLocks>();
            services.AddSingleton<TtlCache>();
            services.AddScoped<ILiveGameAppService, LiveGameAppService>();
            services.AddScoped<IChampionAppService, ChampionAppService>();
            services.AddScoped<IServerStatusAppService, ServerStatusAppService>();
            services.AddScoped<IRankingAppService, RankingAppService>();

            // External services
            services.AddScoped<IEmailService, ConsoleEmailService>();
            services.AddSingleton(TimeProvider.System);
            services.AddSingleton<RiotRateLimiter>();
            services.AddHttpClient<IRiotClient, RiotClient>(client => client.Timeout = TimeSpan.FromSeconds(10));
            services.AddHttpClient<IGameDataSource, DataDragonSource>(client => client.Timeout = TimeSpan.FromSeconds(30));

            // Jobs
            services.AddScoped<IRecurringJobReader, RecurringJobReader>();
            services.AddScoped<IEnqueuedJobDispatcher, EnqueuedJobDispatcher>();
            services.AddScoped<IBackgroundJobAppService, BackgroundJobAppService>();
            services.AddScoped<IBackgroundJobHandler, ItemsSnapshotJobHandler>();
            services.AddScoped<BackgroundJobsEnqueuedTrigger>();
            services.AddScoped<ItemsEnqueuedJobsTrigger>();
            services.AddScoped<ItemRecurringJobsTrigger>();
            services.AddScoped<ItemRecurringJobsWrapper>();
            services.AddScoped<GameDataRecurringJobsTrigger>();
            services.AddScoped<GameDataRecurringJobsWrapper>();
            services.AddScoped<MatchRecurringJobsTrigger>();
            services.AddScoped<MatchRecurringJobsWrapper>();
            services.AddScoped<ServerStatusRecurringJobsTrigger>();
            services.AddScoped<ServerStatusRecurringJobsWrapper>();
            services.AddScoped<RankingRecurringJobsTrigger>();
            services.AddScoped<RankingRecurringJobsWrapper>();

            // Repositories
            services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
            services.AddScoped<IUnitOfWork, UnitOfWork>();
            services.AddScoped<IAuditLogRepository, AuditLogRepository>();
            services.AddScoped<IBackgroundJobRunRepository, BackgroundJobRunRepository>();
            services.AddScoped<IItemRepository, ItemRepository>();
            services.AddScoped<IPlayerRepository, PlayerRepository>();
            services.AddScoped<IMatchRepository, MatchRepository>();
            services.AddScoped<IServerIncidentRepository, ServerIncidentRepository>();

            return services;
        }
    }
}
