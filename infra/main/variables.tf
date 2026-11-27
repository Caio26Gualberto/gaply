variable "aws_profile" {
  type    = string
  default = "pessoal"
}

variable "aws_account_id" {
  type    = string
  default = "992382691552"
}

variable "region" {
  type    = string
  default = "sa-east-1"
}

variable "domain" {
  type    = string
  default = "gaply.online"
}

variable "api_subdomain" {
  type    = string
  default = "api"
}

variable "github_repository" {
  type    = string
  default = "https://github.com/Caio26Gualberto/gaply"
}

variable "amplify_github_token" {
  type      = string
  sensitive = true
}

variable "cloudflare_api_token" {
  type      = string
  sensitive = true
}

variable "ssh_public_key_path" {
  type    = string
  default = "~/.ssh/gaply_deploy.pub"
}

variable "instance_bundle" {
  type    = string
  default = "small_3_1"
}
