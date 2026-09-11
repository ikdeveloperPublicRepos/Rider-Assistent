package com.rider.assistant;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
	@Override
	public void onCreate(Bundle savedInstanceState) {
		registerPlugin(FloatingOverlayPlugin.class);
		super.onCreate(savedInstanceState);
	}
}
