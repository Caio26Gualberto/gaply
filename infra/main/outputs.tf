output "api_ip" {
  value = aws_lightsail_static_ip.api.ip_address
}

output "api_url" {
  value = "https://${var.api_subdomain}.${var.domain}"
}

output "site_url" {
  value = "https://${var.domain}"
}

output "amplify_default_domain" {
  value = "https://main.${aws_amplify_app.site.default_domain}"
}
