using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;

namespace SugarBliss.AspNetMvc.Controllers;

[ApiController]
[Route("{**path}")]
public sealed class ApiProxyController(IHttpClientFactory httpClientFactory, IConfiguration configuration)
    : ControllerBase
{
    private static readonly HashSet<string> HopByHopHeaders = new(StringComparer.OrdinalIgnoreCase)
    {
        "Connection",
        "Keep-Alive",
        "Proxy-Authenticate",
        "Proxy-Authorization",
        "TE",
        "Trailer",
        "Transfer-Encoding",
        "Upgrade",
        "Host",
    };

    [AcceptVerbs("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")]
    public async Task<IActionResult> Forward(string? path)
    {
        var backendBaseUrl = configuration["SugarBliss:BackendBaseUrl"]
            ?? "http://localhost:3000";

        if (!Uri.TryCreate(backendBaseUrl, UriKind.Absolute, out var backendBaseUri)
            || (backendBaseUri.Scheme != Uri.UriSchemeHttp && backendBaseUri.Scheme != Uri.UriSchemeHttps))
        {
            return StatusCode(StatusCodes.Status500InternalServerError, new
            {
                message = "SugarBliss:BackendBaseUrl must be a valid HTTP or HTTPS URL.",
            });
        }

        var relativePath = string.IsNullOrEmpty(path) ? string.Empty : path;
        var targetUri = new Uri(
            $"{backendBaseUri.AbsoluteUri.TrimEnd('/')}/{relativePath}{Request.QueryString}",
            UriKind.Absolute);

        using var upstreamRequest = new HttpRequestMessage(new HttpMethod(Request.Method), targetUri);

        foreach (var header in Request.Headers)
        {
            if (HopByHopHeaders.Contains(header.Key)
                || header.Key.Equals(HeaderNames.ContentLength, StringComparison.OrdinalIgnoreCase)
                || header.Key.Equals(HeaderNames.ContentType, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            upstreamRequest.Headers.TryAddWithoutValidation(header.Key, header.Value.ToArray());
        }

        if (Request.ContentLength is > 0 || Request.Headers.ContainsKey("Transfer-Encoding")
            || HttpMethods.IsPost(Request.Method)
            || HttpMethods.IsPut(Request.Method)
            || HttpMethods.IsPatch(Request.Method))
        {
            upstreamRequest.Content = new StreamContent(Request.Body);
            if (!string.IsNullOrWhiteSpace(Request.ContentType))
            {
                upstreamRequest.Content.Headers.TryAddWithoutValidation(HeaderNames.ContentType, Request.ContentType);
            }

            if (Request.ContentLength.HasValue)
            {
                upstreamRequest.Content.Headers.ContentLength = Request.ContentLength.Value;
            }
        }

        try
        {
            using var upstreamResponse = await httpClientFactory
                .CreateClient("SugarBlissBackend")
                .SendAsync(upstreamRequest, HttpCompletionOption.ResponseHeadersRead, HttpContext.RequestAborted);

            Response.StatusCode = (int)upstreamResponse.StatusCode;
            CopyHeaders(upstreamResponse.Headers, Response.Headers);
            CopyHeaders(upstreamResponse.Content.Headers, Response.Headers);

            if (HttpMethods.IsHead(Request.Method) || upstreamResponse.Content.Headers.ContentLength == 0)
            {
                return new EmptyResult();
            }

            await using var upstreamBody = await upstreamResponse.Content.ReadAsStreamAsync(HttpContext.RequestAborted);
            await upstreamBody.CopyToAsync(Response.Body, HttpContext.RequestAborted);
            return new EmptyResult();
        }
        catch (HttpRequestException) when (!HttpContext.RequestAborted.IsCancellationRequested)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = "SugarBliss backend is unavailable. Start the existing Node.js server or update SugarBliss:BackendBaseUrl.",
            });
        }
    }

    private static void CopyHeaders(
        IEnumerable<KeyValuePair<string, IEnumerable<string>>> source,
        IHeaderDictionary destination)
    {
        foreach (var header in source)
        {
            if (!HopByHopHeaders.Contains(header.Key))
            {
                destination[header.Key] = header.Value.ToArray();
            }
        }
    }
}
