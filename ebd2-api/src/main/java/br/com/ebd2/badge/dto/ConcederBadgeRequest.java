package br.com.ebd2.badge.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record ConcederBadgeRequest(@NotNull UUID badgeId) {
}
