using Ecommerce.API.DTOs.Payments;
using Ecommerce.API.Utils;
using Microsoft.AspNetCore.Mvc;
using Stripe;

namespace Ecommerce.API.Controllers
{

    [ApiController]
    [Route("api/[controller]")]
    public class PaymentsController : ControllerBase
    {
        private readonly IStripeClient _stripeClient;
        private readonly IConfiguration _config;
        public PaymentsController(IStripeClient stripeClient, IConfiguration config)
        {
            _stripeClient = stripeClient;
            _config = config;
        }

        [HttpPost("process")]
        public async Task<IActionResult> ProcessPayment([FromBody] ProcessPaymentDto dto)
        {
            try
            {
                var options = new PaymentIntentCreateOptions
                {
                    Amount = (long)(dto.Amount * 100), // Stripe expects smallest unit (paise)
                    Currency = "inr",
                    Metadata = new Dictionary<string, string>
                {
                    { "company", "Github" }
                }
                };

                var service = new PaymentIntentService();
                var paymentIntent = await service.CreateAsync(options);

                return Ok(new
                {
                    success = true,
                    client_secret = paymentIntent.ClientSecret
                });
            }
            catch (StripeException ex)
            {
                throw new ErrorHandler($"Stripe error: {ex.Message}", 400);
            }
            catch (Exception ex)
            {
                throw new ErrorHandler(ex.Message, 500);
            }
        }
        [HttpGet("stripeapikey")]
        public IActionResult GetStripeApiKey()
        {
            return Ok(new
            {
                stripeApikey = _config["Stripe:PublishableKey"]
            });
        }
    }
}