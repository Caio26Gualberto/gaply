data "cloudflare_zone" "site" {
  filter = {
    name = var.domain
  }
}

locals {
  amplify_records = {
    for sub in aws_amplify_domain_association.site.sub_domain :
    sub.prefix => element(split(" ", trimspace(sub.dns_record)), length(split(" ", trimspace(sub.dns_record))) - 1)
  }

  certificate_record = split(" ", trimspace(aws_amplify_domain_association.site.certificate_verification_dns_record))
}

resource "cloudflare_dns_record" "api" {
  zone_id = data.cloudflare_zone.site.zone_id
  name    = "${var.api_subdomain}.${var.domain}"
  type    = "A"
  content = aws_lightsail_static_ip.api.ip_address
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "apex" {
  zone_id = data.cloudflare_zone.site.zone_id
  name    = var.domain
  type    = "CNAME"
  content = local.amplify_records[""]
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "www" {
  zone_id = data.cloudflare_zone.site.zone_id
  name    = "www.${var.domain}"
  type    = "CNAME"
  content = local.amplify_records["www"]
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "certificate" {
  zone_id = data.cloudflare_zone.site.zone_id
  name    = trimsuffix(local.certificate_record[0], ".")
  type    = "CNAME"
  content = trimsuffix(local.certificate_record[2], ".")
  ttl     = 1
  proxied = false
}
