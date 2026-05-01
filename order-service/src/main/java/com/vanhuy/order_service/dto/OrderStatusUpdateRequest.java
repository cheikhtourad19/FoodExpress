package com.vanhuy.order_service.dto;

import lombok.Data;

@Data
public class OrderStatusUpdateRequest {
    private String status;
}