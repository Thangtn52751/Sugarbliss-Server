var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllersWithViews();
builder.Services.AddHttpClient("SugarBlissBackend", client =>
{
    client.Timeout = Timeout.InfiniteTimeSpan;
});

var app = builder.Build();

app.MapControllers();

app.Run();
