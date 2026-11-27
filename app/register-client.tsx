import { Redirect } from 'expo-router';
import React from 'react';

export default function RegisterClientRedirect() {
  return <Redirect href="/auth?mode=register" />;
}
