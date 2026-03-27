output "namespace" {
  description = "Namespace Kubernetes créé"
  value       = kubernetes_namespace.pixelwar.metadata[0].name
}