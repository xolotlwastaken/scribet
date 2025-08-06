// Test script to update business profile using the correct Next.js API route
// This should replace your current test script

const testUpdateBusinessProfile = async () => {
  try {
    console.log('Testing business profile update via Next.js API route...');
    
    // IMPORTANT: Use your Next.js app URL, not Supabase URL
    const apiUrl = 'http://localhost:3000/api/business-profiles?id=eq.23540c08-099c-4def-86d4-e99a8a43ce57&user_id=eq.82bbff0a-7727-41e7-a714-008f0f498a0d';
    
    const updateData = {
      company_name: 'Updated Test Company Name',
      company_description: 'This is an updated test description',
      industry: 'Updated Technology',
      target_audience: 'Updated target audience',
      collaboration_budget: 'Updated $10,000 - $50,000',
      preferred_niches: ['updated-tech', 'updated-lifestyle']
    };

    console.log('Making PATCH request to:', apiUrl);
    console.log('Update data:', updateData);

    const response = await fetch(apiUrl, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        // Add authentication headers if needed
        // 'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE'
      },
      body: JSON.stringify(updateData)
    });

    console.log('Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error response:', errorText);
      return;
    }

    const result = await response.json();
    console.log('Success! Updated profile:', result);
    
  } catch (error) {
    console.error('Error calling API:', error);
  }
};

// Run the test
testUpdateBusinessProfile();
